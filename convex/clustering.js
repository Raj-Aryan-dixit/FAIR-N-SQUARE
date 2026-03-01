import { query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { spawn } from "child_process";
import path from "path";

// Get user behavior data for clustering
export const getUserBehaviorData = query({
  args: { useML: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const useML = args.useML ?? true;
    const currentUser = await ctx.runQuery(internal.users.getCurrentUser);
    
    // Get all users and their behavior metrics
    const allUsers = await ctx.db.query("users").collect();
    const allExpenses = await ctx.db.query("expenses").collect();
    const allSettlements = await ctx.db.query("settlements").collect();
    
    const userBehaviors = await Promise.all(
      allUsers.map(async (user) => {
        // Calculate metrics for each user
        const userExpenses = allExpenses.filter(e => 
          e.paidByUserId === user._id || e.splits.some(s => s.userId === user._id)
        );
        
        const userSettlements = allSettlements.filter(s =>
          s.paidByUserId === user._id || s.receivedByUserId === user._id
        );

        // Average spend calculation
        const totalSpent = userExpenses.reduce((sum, expense) => {
          const userSplit = expense.splits.find(s => s.userId === user._id);
          return sum + (userSplit ? userSplit.amount : 0);
        }, 0);
        const avgSpend = userExpenses.length > 0 ? totalSpent / userExpenses.length : 0;

        // Payment frequency (expenses paid by user)
        const expensesPaid = allExpenses.filter(e => e.paidByUserId === user._id);
        const paymentFreq = expensesPaid.length;

        // Settlement delays (average days between expense and settlement)
        let avgSettlementDelay = 0;
        if (userSettlements.length > 0) {
          const delays = userSettlements.map(settlement => {
            const relatedExpenses = allExpenses.filter(e => 
              settlement.relatedExpenseIds?.includes(e._id)
            );
            if (relatedExpenses.length > 0) {
              return (settlement.date - relatedExpenses[0].date) / (1000 * 60 * 60 * 24);
            }
            return 0;
          });
          avgSettlementDelay = delays.reduce((sum, delay) => sum + delay, 0) / delays.length;
        }

        // Category preferences
        const categorySpending = {};
        userExpenses.forEach(expense => {
          const category = expense.category || "Other";
          const userSplit = expense.splits.find(s => s.userId === user._id);
          if (userSplit) {
            categorySpending[category] = (categorySpending[category] || 0) + userSplit.amount;
          }
        });
        
        const topCategory = Object.entries(categorySpending)
          .sort(([,a], [,b]) => b - a)[0]?.[0] || "None";

        return {
          userId: user._id,
          name: user.name,
          avgSpend: Math.round(avgSpend * 100) / 100,
          paymentFreq,
          settlementDelay: Math.round(avgSettlementDelay * 100) / 100,
          topCategory,
          totalSpent: Math.round(totalSpent * 100) / 100,
          expenseCount: userExpenses.length
        };
      })
    );

    // Use ML or basic clustering based on parameter
    const clusteringResult = useML 
      ? await performMLClustering(userBehaviors)
      : { clusters: performFallbackClustering(userBehaviors), mlEnabled: false };
    const clusters = clusteringResult.clusters;
    const mlEnabled = clusteringResult.mlEnabled || false;
    
    return {
      users: userBehaviors,
      clusters,
      currentUserId: currentUser._id,
      mlEnabled
    };
  }
});

// ML-powered clustering implementation
async function performMLClustering(users) {
  if (users.length === 0) return { clusters: [], mlEnabled: false };

  try {
    // Call Python ML model
    const mlResult = await callPythonMLModel(users);
    
    if (mlResult.error) {
      console.error("ML clustering failed:", mlResult.error);
      return { clusters: performFallbackClustering(users), mlEnabled: false };
    }
    
    return { clusters: mlResult.clusters, mlEnabled: true };
  } catch (error) {
    console.error("Error calling ML model:", error);
    return { clusters: performFallbackClustering(users), mlEnabled: false };
  }
}

// Call Python ML clustering model
function callPythonMLModel(users) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(process.cwd(), 'ml_clustering', 'user_clustering_model.py');
    const userDataJson = JSON.stringify(users);
    
    const pythonProcess = spawn('python', [scriptPath, userDataJson]);
    
    let output = '';
    let errorOutput = '';
    
    pythonProcess.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });
    
    pythonProcess.on('close', (code) => {
      if (code === 0) {
        try {
          const result = JSON.parse(output);
          resolve(result);
        } catch (parseError) {
          reject(new Error(`Failed to parse ML model output: ${parseError.message}`));
        }
      } else {
        reject(new Error(`Python process exited with code ${code}: ${errorOutput}`));
      }
    });
    
    pythonProcess.on('error', (error) => {
      reject(new Error(`Failed to start Python process: ${error.message}`));
    });
  });
}

// Fallback clustering for when ML model fails
function performFallbackClustering(users) {
  // Normalize data for clustering
  const maxAvgSpend = Math.max(...users.map(u => u.avgSpend));
  const maxPaymentFreq = Math.max(...users.map(u => u.paymentFreq));
  const maxSettlementDelay = Math.max(...users.map(u => u.settlementDelay));

  const normalizedUsers = users.map(user => ({
    ...user,
    normalizedAvgSpend: maxAvgSpend > 0 ? user.avgSpend / maxAvgSpend : 0,
    normalizedPaymentFreq: maxPaymentFreq > 0 ? user.paymentFreq / maxPaymentFreq : 0,
    normalizedSettlementDelay: maxSettlementDelay > 0 ? user.settlementDelay / maxSettlementDelay : 0
  }));

  // Define cluster profiles
  const clusterProfiles = [
    { name: "Heavy Spenders", avgSpend: 0.8, paymentFreq: 0.6, settlementDelay: 0.3 },
    { name: "Frequent Payers", avgSpend: 0.4, paymentFreq: 0.9, settlementDelay: 0.2 },
    { name: "Passive Participants", avgSpend: 0.2, paymentFreq: 0.1, settlementDelay: 0.8 },
    { name: "Balanced Users", avgSpend: 0.5, paymentFreq: 0.5, settlementDelay: 0.4 }
  ];

  // Assign users to clusters based on closest profile
  const clusters = clusterProfiles.map(profile => ({
    ...profile,
    users: [],
    characteristics: getClusterCharacteristics(profile.name)
  }));

  normalizedUsers.forEach(user => {
    let minDistance = Infinity;
    let assignedCluster = 0;

    clusterProfiles.forEach((profile, index) => {
      const distance = Math.sqrt(
        Math.pow(user.normalizedAvgSpend - profile.avgSpend, 2) +
        Math.pow(user.normalizedPaymentFreq - profile.paymentFreq, 2) +
        Math.pow(user.normalizedSettlementDelay - profile.settlementDelay, 2)
      );

      if (distance < minDistance) {
        minDistance = distance;
        assignedCluster = index;
      }
    });

    clusters[assignedCluster].users.push(user);
  });

  return clusters.filter(cluster => cluster.users.length > 0);
}

function getClusterCharacteristics(clusterName) {
  const characteristics = {
    "Heavy Spenders": [
      "High average transaction amounts",
      "Often initiates expensive group activities",
      "May need budget monitoring tools",
      "Likely to be group organizers"
    ],
    "Frequent Payers": [
      "Regularly pays for group expenses",
      "Quick to settle debts",
      "Reliable financial partner",
      "May benefit from payment tracking rewards"
    ],
    "Passive Participants": [
      "Lower spending frequency",
      "Slower to settle payments",
      "May need payment reminders",
      "Benefits from simplified payment flows"
    ],
    "Balanced Users": [
      "Moderate spending patterns",
      "Consistent payment behavior",
      "Good financial discipline",
      "Ideal group expense partners"
    ]
  };

  return characteristics[clusterName] || [];
}