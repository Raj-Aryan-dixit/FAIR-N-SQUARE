"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Search, Shield, TrendingUp } from "lucide-react";
import CreditScoreCard from "@/components/credit-score-card";

export default function CreditScoresPage() {
  const [searchTerm, setSearchTerm] = useState("");
  
  // Get all users from expenses/settlements to show their scores
  const balances = useQuery(api.dashboard.getUserBalances);
  const myScore = useQuery(api.creditScore.getMyScore);
  
  // Get all user IDs from balance data
  const allUserIds = balances ? [
    ...balances.oweDetails.youAreOwedBy.map(u => u.userId),
    ...balances.oweDetails.youOwe.map(u => u.userId)
  ] : [];
  
  const creditScores = useQuery(api.creditScore.getMultipleUserScores, 
    allUserIds.length > 0 ? { userIds: allUserIds } : "skip"
  );

  const filteredScores = creditScores?.filter(score =>
    score.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-6">
      <div className="container mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Credit Scores
            </h1>
            <p className="text-muted-foreground mt-2">
              View payment reliability scores for users you interact with
            </p>
          </div>
        </div>

        {/* My Score */}
        {myScore && (
          <Card className="border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-600" />
                My Credit Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CreditScoreCard userId={myScore.userId} showDetails={true} />
            </CardContent>
          </Card>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Other Users' Scores */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Other Users
          </h2>
          
          {filteredScores.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">
                  {searchTerm ? "No users found matching your search." : "No users with credit scores found. Start making transactions to see scores!"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredScores.map((score) => (
                <CreditScoreCard 
                  key={score.userId} 
                  userId={score.userId} 
                  showDetails={true} 
                />
              ))}
            </div>
          )}
        </div>

        {/* Info Card */}
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200">
          <CardHeader>
            <CardTitle className="text-amber-800">How Credit Scores Work</CardTitle>
          </CardHeader>
          <CardContent className="text-amber-700">
            <ul className="space-y-2 text-sm">
              <li>• <strong>Payment History (50%):</strong> How much of owed money has been paid back</li>
              <li>• <strong>Timeliness (30%):</strong> How quickly payments are made after expenses</li>
              <li>• <strong>Activity (20%):</strong> Number of completed transactions</li>
              <li>• <strong>Score Range:</strong> 0-100 (Excellent: 80+, Good: 60-79, Fair: 40-59, Poor: 0-39)</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}