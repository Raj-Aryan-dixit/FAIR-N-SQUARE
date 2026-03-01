"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, TrendingUp, Clock, DollarSign } from "lucide-react";

export default function CreditScoreCard({ userId, showDetails = false }) {
  const scoreData = useQuery(api.creditScore.getUserCreditScore, { userId });

  if (!scoreData) {
    return (
      <Card className="w-full">
        <CardContent className="p-4">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-8 bg-gray-200 rounded w-1/2"></div>
          </div>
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

  const getRatingColor = (rating) => {
    if (rating === "Excellent") return "bg-green-100 text-green-800";
    if (rating === "Good") return "bg-blue-100 text-blue-800";
    if (rating === "Fair") return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {scoreData.imageUrl && (
              <img
                src={scoreData.imageUrl}
                alt={scoreData.name}
                className="w-10 h-10 rounded-full"
              />
            )}
            <div>
              <CardTitle className="text-lg">{scoreData.name}</CardTitle>
              <Badge className={getRatingColor(scoreData.rating)}>
                {scoreData.rating}
              </Badge>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-gray-500" />
              <span className={`text-2xl font-bold ${getScoreColor(scoreData.creditScore)}`}>
                {scoreData.creditScore}
              </span>
            </div>
            <p className="text-sm text-gray-500">Credit Score</p>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
            style={{ width: `${scoreData.creditScore}%` }}
          ></div>
        </div>

        {showDetails && (
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-green-600" />
              <div>
                <p className="text-sm font-medium">${scoreData.metrics.totalPaid}</p>
                <p className="text-xs text-gray-500">Total Paid</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-sm font-medium">{scoreData.metrics.paymentRatio}%</p>
                <p className="text-xs text-gray-500">Payment Rate</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-600" />
              <div>
                <p className="text-sm font-medium">{scoreData.metrics.avgPaymentDelay}d</p>
                <p className="text-xs text-gray-500">Avg Delay</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-purple-600" />
              <div>
                <p className="text-sm font-medium">{scoreData.metrics.totalTransactions}</p>
                <p className="text-xs text-gray-500">Transactions</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}