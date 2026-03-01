import { query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

// Calculate credit score for a user
export const getUserCreditScore = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    if (!user) return null;

    // Get user's payment history
    const expenses = await ctx.db.query("expenses").collect();
    const settlements = await ctx.db.query("settlements").collect();

    // Filter expenses where this user owes money
    const userDebts = expenses.filter(expense => 
      expense.splits.some(split => split.userId === userId && !split.paid)
    );

    // Filter settlements made by this user
    const userPayments = settlements.filter(s => s.paidByUserId === userId);

    // Calculate metrics
    const totalDebts = userDebts.reduce((sum, expense) => {
      const userSplit = expense.splits.find(s => s.userId === userId);
      return sum + (userSplit?.amount || 0);
    }, 0);

    const totalPaid = userPayments.reduce((sum, s) => sum + s.amount, 0);

    // Payment timeliness (days between expense and settlement)
    let avgPaymentDelay = 0;
    if (userPayments.length > 0) {
      const delays = userPayments.map(payment => {
        const relatedExpense = expenses.find(e => 
          e.splits.some(s => s.userId === userId) && 
          Math.abs(e.date - payment.date) < 30 * 24 * 60 * 60 * 1000 // within 30 days
        );
        return relatedExpense ? (payment.date - relatedExpense.date) / (24 * 60 * 60 * 1000) : 0;
      });
      avgPaymentDelay = delays.reduce((sum, d) => sum + d, 0) / delays.length;
    }

    // Calculate score components (0-100 scale)
    const paymentRatio = totalDebts > 0 ? Math.min((totalPaid / totalDebts) * 100, 100) : 100;
    const timelinessScore = Math.max(100 - (avgPaymentDelay * 2), 0); // Penalty for delays
    const activityScore = Math.min(userPayments.length * 5, 100); // More payments = higher score

    // Final score (weighted average)
    const creditScore = Math.round(
      (paymentRatio * 0.5) + (timelinessScore * 0.3) + (activityScore * 0.2)
    );

    // Determine rating
    let rating = "Poor";
    if (creditScore >= 80) rating = "Excellent";
    else if (creditScore >= 60) rating = "Good";
    else if (creditScore >= 40) rating = "Fair";

    return {
      userId,
      name: user.name,
      imageUrl: user.imageUrl,
      creditScore,
      rating,
      metrics: {
        totalPaid,
        totalDebts,
        paymentRatio: Math.round(paymentRatio),
        avgPaymentDelay: Math.round(avgPaymentDelay),
        totalTransactions: userPayments.length
      }
    };
  },
});

// Get credit scores for multiple users
export const getMultipleUserScores = query({
  args: { userIds: v.array(v.id("users")) },
  handler: async (ctx, { userIds }) => {
    const scores = await Promise.all(
      userIds.map(userId => ctx.runQuery(internal.creditScore.getUserCreditScore, { userId }))
    );
    return scores.filter(Boolean);
  },
});

// Get current user's own credit score
export const getMyScore = query({
  handler: async (ctx) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);
    return await ctx.runQuery(internal.creditScore.getUserCreditScore, { userId: user._id });
  },
});