"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, TrendingUp, Clock, CreditCard, Brain, Settings } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from "recharts";

const CLUSTER_COLORS = {
  "Heavy Spenders": "#ef4444",
  "Frequent Payers": "#22c55e", 
  "Passive Participants": "#f59e0b",
  "Balanced Users": "#3b82f6"
};

export default function UserBehaviorClustering() {
  const [selectedCluster, setSelectedCluster] = useState(null);
  const [useMLClustering, setUseMLClustering] = useState(true);
  const behaviorData = useQuery(api.clustering.getUserBehaviorData, { useML: useMLClustering });

  if (!behaviorData) {
    return <div className="p-6">Loading behavior analysis...</div>;
  }

  const { users, clusters, currentUserId } = behaviorData;
  const currentUserCluster = clusters.find(cluster => 
    cluster.users.some(user => user.userId === currentUserId)
  );

  // Prepare data for charts
  const clusterDistribution = clusters.map(cluster => ({
    name: cluster.name,
    value: cluster.users.length,
    color: CLUSTER_COLORS[cluster.name]
  }));

  const spendingComparison = clusters.map(cluster => ({
    name: cluster.name.replace(" ", "\n"),
    avgSpend: cluster.users.reduce((sum, user) => sum + user.avgSpend, 0) / cluster.users.length,
    paymentFreq: cluster.users.reduce((sum, user) => sum + user.paymentFreq, 0) / cluster.users.length,
    color: CLUSTER_COLORS[cluster.name]
  }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">User Behavior Analysis</h1>
          <p className="text-muted-foreground">AI-powered clustering based on spending patterns</p>
        </div>
        <div className="flex items-center gap-4">
          <Button
            variant={useMLClustering ? "default" : "outline"}
            size="sm"
            onClick={() => setUseMLClustering(!useMLClustering)}
            className="flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            {useMLClustering ? "ML Mode" : "Basic Mode"}
          </Button>
          <Badge variant="outline" className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            {behaviorData?.mlEnabled ? "ML Clustering" : "Basic Clustering"}
          </Badge>
        </div>
      </div>

      {/* Current User Cluster */}
      {currentUserCluster && (
        <Card className="border-2 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Your Behavior Profile: {currentUserCluster.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">Characteristics:</h4>
                <ul className="space-y-1">
                  {currentUserCluster.characteristics.map((char, index) => (
                    <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2 flex-shrink-0"></span>
                      {char}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Cluster Size:</span>
                  <span className="font-medium">{currentUserCluster.users.length} users</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Your Avg Spend:</span>
                  <span className="font-medium">
                    ${users.find(u => u.userId === currentUserId)?.avgSpend.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="w-4 h-4" />
              Total Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Brain className="w-4 h-4" />
              Clusters Found
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{clusters.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Avg Spend Range
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${Math.min(...users.map(u => u.avgSpend)).toFixed(0)}-${Math.max(...users.map(u => u.avgSpend)).toFixed(0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Settlement Range
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.min(...users.map(u => u.settlementDelay)).toFixed(0)}-{Math.max(...users.map(u => u.settlementDelay)).toFixed(0)} days
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cluster Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Cluster Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={clusterDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {clusterDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Spending Comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Average Spending by Cluster</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={spendingComparison}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => [`$${value.toFixed(2)}`, 'Avg Spend']} />
                <Bar dataKey="avgSpend" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Cluster Details */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Behavior Clusters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {clusters.map((cluster, index) => (
            <Card key={index} className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => setSelectedCluster(selectedCluster === index ? null : index)}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: CLUSTER_COLORS[cluster.name] }}
                    ></div>
                    {cluster.name}
                  </span>
                  <Badge variant="secondary">{cluster.users.length} users</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Avg Spend</span>
                      <div className="font-medium">
                        ${(cluster.users.reduce((sum, user) => sum + user.avgSpend, 0) / cluster.users.length).toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Payments</span>
                      <div className="font-medium">
                        {(cluster.users.reduce((sum, user) => sum + user.paymentFreq, 0) / cluster.users.length).toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Delay</span>
                      <div className="font-medium">
                        {(cluster.users.reduce((sum, user) => sum + user.settlementDelay, 0) / cluster.users.length).toFixed(1)}d
                      </div>
                    </div>
                  </div>

                  {selectedCluster === index && (
                    <div className="mt-4 space-y-3 border-t pt-3">
                      <div>
                        <h4 className="font-medium mb-2">Characteristics:</h4>
                        <ul className="space-y-1">
                          {cluster.characteristics.map((char, charIndex) => (
                            <li key={charIndex} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full mt-2 flex-shrink-0"></span>
                              {char}
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div>
                        <h4 className="font-medium mb-2">Users in this cluster:</h4>
                        <div className="flex flex-wrap gap-2">
                          {cluster.users.slice(0, 6).map((user) => (
                            <div key={user.userId} className="flex items-center gap-1 text-xs bg-muted rounded-full px-2 py-1">
                              <Avatar className="w-4 h-4">
                                <AvatarFallback className="text-xs">{user.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              {user.userId === currentUserId ? "You" : user.name}
                            </div>
                          ))}
                          {cluster.users.length > 6 && (
                            <span className="text-xs text-muted-foreground px-2 py-1">
                              +{cluster.users.length - 6} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}