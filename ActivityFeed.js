import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import './ActivityFeed.css';

const ActivityFeed = () => {
  const { currentUser } = useAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    const fetchActivities = async () => {
      try {
        // Query for activities related to user's notes (owned or shared)
        const activitiesQuery = query(
          collection(db, 'activity'),
          where('actorUid', '==', currentUser.uid),
          orderBy('timestamp', 'desc'),
          limit(20)
        );

        const unsubscribe = onSnapshot(activitiesQuery, (snapshot) => {
          const activityList = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setActivities(activityList);
          setLoading(false);
        });

        return unsubscribe;
      } catch (error) {
        console.error('Error fetching activities:', error);
        setLoading(false);
      }
    };

    fetchActivities();
  }, [currentUser]);

  const getActionIcon = (action) => {
    switch (action) {
      case 'created':
        return '📝';
      case 'edited':
        return '✏️';
      case 'deleted':
        return '🗑️';
      case 'shared':
        return '📤';
      default:
        return '📋';
    }
  };

  const getActionText = (action) => {
    switch (action) {
      case 'created':
        return 'created a note';
      case 'edited':
        return 'edited a note';
      case 'deleted':
        return 'deleted a note';
      case 'shared':
        return 'shared a note';
      default:
        return 'performed an action';
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'Recently';
    
    try {
      if (timestamp.toDate) {
        return formatDistanceToNow(timestamp.toDate(), { addSuffix: true });
      }
      return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
    } catch {
      return 'Recently';
    }
  };

  if (loading) {
    return (
      <div className="activity-feed">
        <div className="loading">Loading activities...</div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="activity-feed">
        <div className="empty-state">
          <p>No recent activity</p>
        </div>
      </div>
    );
  }

  return (
    <div className="activity-feed">
      <div className="activity-list">
        {activities.map((activity) => (
          <div key={activity.id} className="activity-item">
            <div className="activity-icon">
              {getActionIcon(activity.action)}
            </div>
            <div className="activity-content">
              <div className="activity-text">
                You {getActionText(activity.action)}
              </div>
              <div className="activity-time">
                {formatTimestamp(activity.timestamp)}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {activities.length >= 20 && (
        <div className="activity-footer">
          <small>Showing last 20 activities</small>
        </div>
      )}
    </div>
  );
};

export default ActivityFeed;
