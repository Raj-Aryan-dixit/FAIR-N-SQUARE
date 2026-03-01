"use client";

import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp, DollarSign, CreditCard, Brain, Target, Calendar } from "lucide-react";
import CreditScoreCard from "./credit-score-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

function MyCreditScoreCard() {
  const myScore = useQuery(api.creditScore.getMyScore);
  
  if (!myScore) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">My Credit Score</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse h-8 bg-gray-200 rounded"></div>
        </CardContent>
      </Card>
    );
  }

  const getScoreColor = (score) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-blue-600";
    if (score >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">My Credit Score</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${getScoreColor(myScore.creditScore)}`}>
          {myScore.creditScore}
        </div>
        <p className="text-xs text-muted-foreground">{myScore.rating}</p>
      </CardContent>
    </Card>
  );
}

export default function SpendingAnalytics() {
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Savings calculator state
  const [goalName, setGoalName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [currentSavings, setCurrentSavings] = useState("");
  const [savingsResult, setSavingsResult] = useState(null);

  const calculateSavings = () => {
    const target = parseFloat(targetAmount);
    const months = parseInt(timeframe);
    const current = parseFloat(currentSavings) || 0;
    
    if (!target || !months || target <= 0 || months <= 0) return;

    const remaining = target - current;
    const monthlyRequired = remaining / months;
    
    const avgMonthlySpending = spendingData && Object.keys(spendingData.monthlySpending).length > 0
      ? Object.values(spendingData.monthlySpending).reduce((sum, val) => sum + val, 0) / Object.keys(spendingData.monthlySpending).length
      : 0;

    const savingsPercentage = avgMonthlySpending > 0 
      ? (monthlyRequired / avgMonthlySpending * 100).toFixed(1)
      : 0;

    setSavingsResult({
      goalName: goalName || "Your Goal",
      targetAmount: target,
      currentSavings: current,
      remaining,
      months,
      monthlyRequired,
      avgMonthlySpending,
      savingsPercentage,
      dailyRequired: monthlyRequired / 30,
      weeklyRequired: monthlyRequired / 4.33
    });
  };
  
  const spendingData = useQuery(api.analytics.getUserSpendingData);

  const handleAIAnalysis = async () => {
    if (!spendingData) return;
    
    setIsAnalyzing(true);

    // Enhanced analysis
    const categoryEntries = Object.entries(spendingData.categorySpending)
      .sort(([,a], [,b]) => b - a);
    
    const monthlyEntries = Object.entries(spendingData.monthlySpending)
      .sort(([a], [b]) => a.localeCompare(b));
    
    const avgMonthly = monthlyEntries.length > 0 
      ? spendingData.totalSpent / monthlyEntries.length
      : 0;
    
    const avgPerTransaction = spendingData.expenseCount > 0 
      ? spendingData.totalSpent / spendingData.expenseCount
      : 0;

    // Calculate trends
    let trend = "stable";
    if (monthlyEntries.length >= 2) {
      const recent = monthlyEntries.slice(-3).reduce((sum, [,amt]) => sum + amt, 0) / 3;
      const earlier = monthlyEntries.slice(0, -3).reduce((sum, [,amt]) => sum + amt, 0) / Math.max(1, monthlyEntries.length - 3);
      if (recent > earlier * 1.1) trend = "increasing";
      else if (recent < earlier * 0.9) trend = "decreasing";
    }

    setTimeout(() => {
      setAiAnalysis({
        spendingOverview: {
          title: "Spending Overview",
          points: [
            `Total expenses: ${spendingData.expenseCount} transactions`,
            `Total amount: $${spendingData.totalSpent.toFixed(2)}`,
            `Average per transaction: $${avgPerTransaction.toFixed(2)}`,
            `Average monthly spending: $${avgMonthly.toFixed(2)}`,
            `Spending trend: ${trend} over time`
          ]
        },
        categoryAnalysis: {
          title: "Category Breakdown",
          points: [
            `Top spending category: ${categoryEntries[0] ? categoryEntries[0][0] : 'N/A'} ($${categoryEntries[0] ? categoryEntries[0][1].toFixed(2) : '0'})`,
            `Category diversity: ${categoryEntries.length} different categories`,
            `Top 3 categories account for: $${categoryEntries.slice(0, 3).reduce((sum, [,amt]) => sum + amt, 0).toFixed(2)}`,
            `Largest single category: ${categoryEntries[0] ? ((categoryEntries[0][1] / spendingData.totalSpent) * 100).toFixed(1) : 0}% of total spending`,
            categoryEntries.length > 5 ? "Good category diversification" : "Consider tracking more specific categories"
          ]
        },
        trendAnalysis: {
          title: "Spending Trends",
          points: [
            `Monthly spending pattern: ${trend}`,
            monthlyEntries.length >= 3 ? `Most expensive month: $${Math.max(...monthlyEntries.map(([,amt]) => amt)).toFixed(2)}` : "Need more data for trend analysis",
            monthlyEntries.length >= 3 ? `Least expensive month: $${Math.min(...monthlyEntries.map(([,amt]) => amt)).toFixed(2)}` : "Track expenses for 3+ months for better insights",
            `Spending consistency: ${monthlyEntries.length >= 2 ? (avgMonthly > 0 ? ((Math.max(...monthlyEntries.map(([,amt]) => amt)) - Math.min(...monthlyEntries.map(([,amt]) => amt))) / avgMonthly * 100).toFixed(0) : 0) + '% variation' : 'Need more data'}`,
            avgPerTransaction > 100 ? "Higher value transactions - consider bulk purchases" : "Frequent smaller transactions"
          ]
        },
        recommendations: {
          title: "Personalized Recommendations",
          points: [
            spendingData.totalSpent > 2000 ? "💰 Set monthly budgets for top 3 categories" : "📊 Continue tracking to build spending patterns",
            categoryEntries[0] && categoryEntries[0][1] > spendingData.totalSpent * 0.4 ? `🎯 Focus on reducing ${categoryEntries[0][0]} expenses` : "✅ Good spending distribution across categories",
            trend === "increasing" ? "📈 Monitor rising expenses - consider cost-cutting measures" : trend === "decreasing" ? "📉 Great job reducing expenses!" : "📊 Maintain current spending discipline",
            avgPerTransaction > 200 ? "🛒 Consider splitting large purchases across months" : "💡 Small frequent expenses add up - track daily spending",
            monthlyEntries.length < 3 ? "📅 Track for 3+ months to get better insights" : "🎯 Set savings goals based on your spending patterns"
          ]
        },
        actionItems: {
          title: "Next Steps",
          points: [
            "📋 Review and categorize any 'Other' expenses",
            categoryEntries[0] ? `🔍 Analyze ${categoryEntries[0][0]} expenses for potential savings` : "📊 Add more expense categories",
            "💡 Set up monthly spending alerts for top categories",
            avgMonthly > 0 ? `🎯 Try the savings calculator with $${(avgMonthly * 0.1).toFixed(0)} monthly target` : "💰 Start setting small savings goals",
            "📱 Consider using expense tracking apps for real-time monitoring"
          ]
        }
      });
      setIsAnalyzing(false);
    }, 2000);
  };

  if (!spendingData) {
    return <div className="p-6">Loading spending data...</div>;
  }

  // Prepare data for charts
  const categoryData = Object.entries(spendingData.categorySpending).map(([category, amount]) => ({
    name: category,
    value: Number(amount.toFixed(2))
  }));

  const monthlyData = Object.entries(spendingData.monthlySpending)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amount]) => ({
      month,
      amount: Number(amount.toFixed(2))
    }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Spending Analytics</h1>
        <Button 
          onClick={handleAIAnalysis} 
          disabled={isAnalyzing || !spendingData}
          className="flex items-center gap-2"
        >
          <Brain className="w-4 h-4" />
          {isAnalyzing ? "Analyzing..." : "Generate Insights"}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${spendingData.totalSpent.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{spendingData.expenseCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg per Expense</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${spendingData.expenseCount > 0 ? (spendingData.totalSpent / spendingData.expenseCount).toFixed(2) : '0.00'}
            </div>
          </CardContent>
        </Card>

        <MyCreditScoreCard />
      </div>

      <Tabs defaultValue="categories" className="space-y-4">
        <TabsList>
          <TabsTrigger value="categories">By Category</TabsTrigger>
          <TabsTrigger value="monthly">Monthly Trends</TabsTrigger>
          <TabsTrigger value="savings">Savings Goals</TabsTrigger>
          {aiAnalysis && <TabsTrigger value="ai">AI Insights</TabsTrigger>}
        </TabsList>

        <TabsContent value="categories">
          <Card>
            <CardHeader>
              <CardTitle>Spending by Category</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monthly">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Spending Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                  <Legend />
                  <Bar dataKey="amount" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="savings">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Savings Goal Calculator
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="goalName">What do you want to buy?</Label>
                    <Input
                      id="goalName"
                      placeholder="e.g., New Laptop, Vacation, Car"
                      value={goalName}
                      onChange={(e) => setGoalName(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="targetAmount">Target Amount ($)</Label>
                    <Input
                      id="targetAmount"
                      type="number"
                      placeholder="1500"
                      value={targetAmount}
                      onChange={(e) => setTargetAmount(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="timeframe">Timeframe (months)</Label>
                    <Input
                      id="timeframe"
                      type="number"
                      placeholder="12"
                      value={timeframe}
                      onChange={(e) => setTimeframe(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="currentSavings">Current Savings ($)</Label>
                    <Input
                      id="currentSavings"
                      type="number"
                      placeholder="0"
                      value={currentSavings}
                      onChange={(e) => setCurrentSavings(e.target.value)}
                    />
                  </div>
                </div>
                
                <Button onClick={calculateSavings} className="w-full">
                  Calculate Savings Plan
                </Button>
              </CardContent>
            </Card>

            {savingsResult && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Monthly Savings
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-blue-600">
                        ${savingsResult.monthlyRequired.toFixed(2)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        per month for {savingsResult.months} months
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Weekly Savings
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">
                        ${savingsResult.weeklyRequired.toFixed(2)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        ${savingsResult.dailyRequired.toFixed(2)} per day
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <Target className="w-4 h-4" />
                        Progress
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-purple-600">
                        {((savingsResult.currentSavings / savingsResult.targetAmount) * 100).toFixed(1)}%
                      </div>
                      <p className="text-xs text-muted-foreground">
                        ${savingsResult.remaining.toFixed(2)} remaining
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Spending Impact
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-orange-600">
                        {savingsResult.savingsPercentage}%
                      </div>
                      <p className="text-xs text-muted-foreground">
                        of your avg monthly spending
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Savings Plan for "{savingsResult.goalName}"</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span>Target Amount:</span>
                        <span className="font-semibold">${savingsResult.targetAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Current Savings:</span>
                        <span className="font-semibold">${savingsResult.currentSavings.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Amount Needed:</span>
                        <span className="font-semibold text-red-600">${savingsResult.remaining.toFixed(2)}</span>
                      </div>
                      <hr />
                      <div className="flex justify-between text-lg">
                        <span>Monthly Savings Required:</span>
                        <span className="font-bold text-blue-600">${savingsResult.monthlyRequired.toFixed(2)}</span>
                      </div>
                      
                      {savingsResult.avgMonthlySpending > 0 && (
                        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                          <p className="text-sm">
                            💡 <strong>Tip:</strong> Based on your spending history (avg ${savingsResult.avgMonthlySpending.toFixed(2)}/month), 
                            you need to save {savingsResult.savingsPercentage}% of your monthly spending to reach this goal.
                            {savingsResult.savingsPercentage > 30 
                              ? " Consider extending the timeframe or reducing expenses in some categories."
                              : " This seems achievable with your current spending pattern!"
                            }
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </TabsContent>

        {aiAnalysis && (
          <TabsContent value="ai">
            <div className="space-y-6">
              {/* Spending Overview */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    {aiAnalysis.spendingOverview.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {aiAnalysis.spendingOverview.points.map((point, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></span>
                        <span className="text-sm text-muted-foreground">{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {/* Category Analysis */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5" />
                    {aiAnalysis.categoryAnalysis.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {aiAnalysis.categoryAnalysis.points.map((point, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></span>
                        <span className="text-sm text-muted-foreground">{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {/* Trend Analysis */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    {aiAnalysis.trendAnalysis.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {aiAnalysis.trendAnalysis.points.map((point, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></span>
                        <span className="text-sm text-muted-foreground">{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Recommendations */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="w-5 h-5" />
                      {aiAnalysis.recommendations.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {aiAnalysis.recommendations.points.map((point, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-lg flex-shrink-0">{point.charAt(0)}</span>
                          <span className="text-sm text-muted-foreground">{point.slice(2)}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Action Items */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="w-5 h-5" />
                      {aiAnalysis.actionItems.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {aiAnalysis.actionItems.points.map((point, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-lg flex-shrink-0">{point.charAt(0)}</span>
                          <span className="text-sm text-muted-foreground">{point.slice(2)}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}