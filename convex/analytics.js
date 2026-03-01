import { query, action } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

// Get user spending data for analysis
export const getUserSpendingData = query({
  handler: async (ctx) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);
    
    // Get all expenses where user is involved (as payer or in splits)
    const allExpenses = await ctx.db.query("expenses").collect();
    
    const userExpenses = allExpenses.filter(expense => {
      const isPayer = expense.paidByUserId === user._id;
      const isInSplit = expense.splits.some(split => split.userId === user._id);
      return isPayer || isInSplit;
    });

    // Calculate spending by category
    const categorySpending = {};
    const monthlySpending = {};
    let totalSpent = 0;

    userExpenses.forEach(expense => {
      const category = expense.category || "Other";
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      // Calculate user's share of the expense
      let userShare = 0;
      if (expense.paidByUserId === user._id) {
        // User paid, so their share is what they're not getting back
        const totalOwed = expense.splits
          .filter(split => split.userId !== user._id)
          .reduce((sum, split) => sum + split.amount, 0);
        userShare = expense.amount - totalOwed;
      } else {
        // User didn't pay, so their share is what they owe
        const userSplit = expense.splits.find(split => split.userId === user._id);
        userShare = userSplit ? userSplit.amount : 0;
      }

      // Category spending
      categorySpending[category] = (categorySpending[category] || 0) + userShare;
      
      // Monthly spending
      monthlySpending[monthKey] = (monthlySpending[monthKey] || 0) + userShare;
      
      totalSpent += userShare;
    });

    return {
      categorySpending,
      monthlySpending,
      totalSpent,
      expenseCount: userExpenses.length,
      expenses: userExpenses.slice(0, 10) // Recent 10 expenses for context
    };
  }
});

