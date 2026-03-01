import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
import json
import sys
from datetime import datetime, timedelta

class UserTransactionClustering:
    def __init__(self, n_clusters=4):
        self.n_clusters = n_clusters
        self.scaler = StandardScaler()
        self.kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        self.pca = PCA(n_components=2)
        self.cluster_labels = {
            0: "Heavy Spenders",
            1: "Frequent Payers", 
            2: "Passive Participants",
            3: "Balanced Users"
        }
        
    def prepare_features(self, user_data):
        """Extract and engineer features from user transaction data"""
        features = []
        
        for user in user_data:
            # Basic spending metrics
            avg_spend = user.get('avgSpend', 0)
            payment_freq = user.get('paymentFreq', 0)
            settlement_delay = user.get('settlementDelay', 0)
            total_spent = user.get('totalSpent', 0)
            expense_count = user.get('expenseCount', 0)
            
            # Derived features
            spend_per_transaction = total_spent / max(expense_count, 1)
            payment_consistency = payment_freq / max(expense_count, 1)
            settlement_efficiency = 1 / (settlement_delay + 1)  # Inverse of delay
            
            # Spending behavior ratios
            high_value_ratio = 1 if avg_spend > 50 else 0  # Threshold for high-value transactions
            active_user_score = min(payment_freq * 0.1 + expense_count * 0.05, 1)
            
            features.append([
                avg_spend,
                payment_freq,
                settlement_delay,
                spend_per_transaction,
                payment_consistency,
                settlement_efficiency,
                high_value_ratio,
                active_user_score,
                total_spent,
                expense_count
            ])
            
        return np.array(features)
    
    def find_optimal_clusters(self, features, max_clusters=8):
        """Find optimal number of clusters using elbow method and silhouette score"""
        silhouette_scores = []
        inertias = []
        
        for k in range(2, min(max_clusters + 1, len(features))):
            kmeans_temp = KMeans(n_clusters=k, random_state=42, n_init=10)
            cluster_labels = kmeans_temp.fit_predict(features)
            
            silhouette_avg = silhouette_score(features, cluster_labels)
            silhouette_scores.append(silhouette_avg)
            inertias.append(kmeans_temp.inertia_)
        
        # Find optimal k (highest silhouette score)
        optimal_k = silhouette_scores.index(max(silhouette_scores)) + 2
        return optimal_k, silhouette_scores, inertias
    
    def fit_predict(self, user_data):
        """Fit the clustering model and predict clusters"""
        if len(user_data) < 4:
            # Not enough data for clustering, assign all to balanced users
            return [3] * len(user_data)
            
        features = self.prepare_features(user_data)
        
        # Normalize features
        features_scaled = self.scaler.fit_transform(features)
        
        # Find optimal number of clusters
        optimal_k, _, _ = self.find_optimal_clusters(features_scaled)
        self.n_clusters = min(optimal_k, 4)  # Cap at 4 for UI consistency
        self.kmeans = KMeans(n_clusters=self.n_clusters, random_state=42, n_init=10)
        
        # Fit and predict
        cluster_labels = self.kmeans.fit_predict(features_scaled)
        
        # Map clusters to meaningful labels based on centroids
        cluster_labels = self._map_clusters_to_labels(features_scaled, cluster_labels)
        
        return cluster_labels
    
    def _map_clusters_to_labels(self, features, cluster_labels):
        """Map cluster numbers to meaningful business labels"""
        centroids = self.kmeans.cluster_centers_
        
        # Calculate characteristics for each cluster
        cluster_characteristics = {}
        for i in range(self.n_clusters):
            cluster_mask = cluster_labels == i
            if np.sum(cluster_mask) > 0:
                cluster_features = features[cluster_mask]
                
                # Key metrics (using original feature indices)
                avg_spend_score = np.mean(cluster_features[:, 0])  # avg_spend (scaled)
                payment_freq_score = np.mean(cluster_features[:, 1])  # payment_freq (scaled)
                settlement_delay_score = np.mean(cluster_features[:, 2])  # settlement_delay (scaled)
                
                cluster_characteristics[i] = {
                    'avg_spend': avg_spend_score,
                    'payment_freq': payment_freq_score,
                    'settlement_delay': settlement_delay_score
                }
        
        # Map to business labels based on characteristics
        label_mapping = {}
        used_labels = set()
        
        for cluster_id, chars in cluster_characteristics.items():
            if chars['avg_spend'] > 0.5 and cluster_id not in used_labels:
                label_mapping[cluster_id] = 0  # Heavy Spenders
                used_labels.add(0)
            elif chars['payment_freq'] > 0.5 and chars['settlement_delay'] < 0.3 and 1 not in used_labels:
                label_mapping[cluster_id] = 1  # Frequent Payers
                used_labels.add(1)
            elif chars['settlement_delay'] > 0.5 and 2 not in used_labels:
                label_mapping[cluster_id] = 2  # Passive Participants
                used_labels.add(2)
            else:
                label_mapping[cluster_id] = 3  # Balanced Users
        
        # Apply mapping
        mapped_labels = np.array([label_mapping.get(label, 3) for label in cluster_labels])
        return mapped_labels
    
    def get_cluster_insights(self, user_data, cluster_labels):
        """Generate insights for each cluster"""
        clusters = {}
        
        for i in range(4):  # Always return 4 cluster types
            cluster_mask = np.array(cluster_labels) == i
            cluster_users = [user for j, user in enumerate(user_data) if cluster_mask[j]]
            
            if len(cluster_users) > 0:
                clusters[i] = {
                    'name': self.cluster_labels[i],
                    'users': cluster_users,
                    'size': len(cluster_users),
                    'characteristics': self._get_cluster_characteristics(i),
                    'avg_metrics': self._calculate_cluster_metrics(cluster_users)
                }
            else:
                clusters[i] = {
                    'name': self.cluster_labels[i],
                    'users': [],
                    'size': 0,
                    'characteristics': self._get_cluster_characteristics(i),
                    'avg_metrics': {}
                }
        
        return clusters
    
    def _get_cluster_characteristics(self, cluster_id):
        """Get predefined characteristics for each cluster type"""
        characteristics = {
            0: [  # Heavy Spenders
                "High average transaction amounts",
                "Often initiates expensive group activities", 
                "May need budget monitoring tools",
                "Likely to be group organizers"
            ],
            1: [  # Frequent Payers
                "Regularly pays for group expenses",
                "Quick to settle debts",
                "Reliable financial partner",
                "May benefit from payment tracking rewards"
            ],
            2: [  # Passive Participants
                "Lower spending frequency",
                "Slower to settle payments",
                "May need payment reminders",
                "Benefits from simplified payment flows"
            ],
            3: [  # Balanced Users
                "Moderate spending patterns",
                "Consistent payment behavior", 
                "Good financial discipline",
                "Ideal group expense partners"
            ]
        }
        return characteristics.get(cluster_id, [])
    
    def _calculate_cluster_metrics(self, cluster_users):
        """Calculate average metrics for a cluster"""
        if not cluster_users:
            return {}
            
        metrics = {
            'avg_spend': np.mean([user['avgSpend'] for user in cluster_users]),
            'avg_payment_freq': np.mean([user['paymentFreq'] for user in cluster_users]),
            'avg_settlement_delay': np.mean([user['settlementDelay'] for user in cluster_users]),
            'total_spent': np.sum([user['totalSpent'] for user in cluster_users])
        }
        return metrics

def main():
    """Main function to run clustering from command line"""
    if len(sys.argv) != 2:
        print("Usage: python user_clustering_model.py <json_data>")
        sys.exit(1)
    
    try:
        # Parse input data
        user_data = json.loads(sys.argv[1])
        
        # Initialize and run clustering
        clustering_model = UserTransactionClustering()
        cluster_labels = clustering_model.fit_predict(user_data)
        clusters = clustering_model.get_cluster_insights(user_data, cluster_labels)
        
        # Add cluster labels to user data
        for i, user in enumerate(user_data):
            user['cluster'] = int(cluster_labels[i])
            user['clusterName'] = clustering_model.cluster_labels[cluster_labels[i]]
        
        # Return results
        result = {
            'users': user_data,
            'clusters': list(clusters.values()),
            'model_info': {
                'n_clusters': clustering_model.n_clusters,
                'algorithm': 'KMeans',
                'features_used': [
                    'avg_spend', 'payment_freq', 'settlement_delay',
                    'spend_per_transaction', 'payment_consistency', 
                    'settlement_efficiency', 'high_value_ratio', 
                    'active_user_score', 'total_spent', 'expense_count'
                ]
            }
        }
        
        print(json.dumps(result))
        
    except Exception as e:
        error_result = {
            'error': str(e),
            'users': [],
            'clusters': []
        }
        print(json.dumps(error_result))
        sys.exit(1)

if __name__ == "__main__":
    main()