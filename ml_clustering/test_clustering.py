import json
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from user_clustering_model import UserTransactionClustering

def test_clustering():
    """Test the clustering model with sample data"""
    
    # Sample user data for testing
    sample_users = [
        {
            "userId": "user1",
            "name": "Alice Johnson",
            "avgSpend": 85.50,
            "paymentFreq": 12,
            "settlementDelay": 2.5,
            "totalSpent": 1025.00,
            "expenseCount": 12,
            "topCategory": "Restaurants"
        },
        {
            "userId": "user2", 
            "name": "Bob Smith",
            "avgSpend": 25.30,
            "paymentFreq": 3,
            "settlementDelay": 8.2,
            "totalSpent": 202.40,
            "expenseCount": 8,
            "topCategory": "Groceries"
        },
        {
            "userId": "user3",
            "name": "Carol Davis",
            "avgSpend": 45.75,
            "paymentFreq": 15,
            "settlementDelay": 1.8,
            "totalSpent": 686.25,
            "expenseCount": 15,
            "topCategory": "Transportation"
        },
        {
            "userId": "user4",
            "name": "David Wilson",
            "avgSpend": 120.00,
            "paymentFreq": 8,
            "settlementDelay": 3.1,
            "totalSpent": 960.00,
            "expenseCount": 8,
            "topCategory": "Entertainment"
        },
        {
            "userId": "user5",
            "name": "Eva Brown",
            "avgSpend": 35.20,
            "paymentFreq": 6,
            "settlementDelay": 5.5,
            "totalSpent": 211.20,
            "expenseCount": 6,
            "topCategory": "Shopping"
        }
    ]
    
    print("Testing ML Clustering Model")
    print("=" * 50)
    
    try:
        # Initialize clustering model
        clustering_model = UserTransactionClustering()
        
        # Run clustering
        cluster_labels = clustering_model.fit_predict(sample_users)
        clusters = clustering_model.get_cluster_insights(sample_users, cluster_labels)
        
        # Display results
        print(f"Successfully clustered {len(sample_users)} users into {len([c for c in clusters.values() if c['size'] > 0])} active clusters")
        print()
        
        for cluster_id, cluster in clusters.items():
            if cluster['size'] > 0:
                print(f"Cluster: {cluster['name']}")
                print(f"Size: {cluster['size']} users")
                print("Users:")
                for user in cluster['users']:
                    print(f"  - {user['name']}: ${user['avgSpend']:.2f} avg, {user['paymentFreq']} payments")
                print("Characteristics:")
                for char in cluster['characteristics']:
                    print(f"  • {char}")
                print()
        
        # Test with JSON output (simulating command line usage)
        print("Testing JSON output format...")
        result = {
            'users': sample_users,
            'clusters': list(clusters.values()),
            'model_info': {
                'n_clusters': clustering_model.n_clusters,
                'algorithm': 'KMeans'
            }
        }
        
        print("✓ JSON serialization successful")
        print(f"✓ Output size: {len(json.dumps(result))} characters")
        
        return True
        
    except Exception as e:
        print(f"✗ Error during testing: {str(e)}")
        return False

if __name__ == "__main__":
    success = test_clustering()
    if success:
        print("\n✓ All tests passed! The ML clustering model is ready to use.")
    else:
        print("\n✗ Tests failed. Please check the error messages above.")
        sys.exit(1)