import React, { useEffect, useState } from 'react';
import { dashboardService } from '../services/api';
import { Notification } from '../types';
import './Notifications.css';

const Notifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await dashboardService.getNotifications();
        setNotifications(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load notifications');
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, []);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-50">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-danger">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="mb-4">
        <h1>Notifications</h1>
        <p className="text-muted">Stay updated with important announcements and messages</p>
      </div>

      {notifications.length === 0 ? (
        <div className="alert alert-info">
          <i className="fas fa-info-circle me-2"></i>
          No notifications available.
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <h5 className="mb-0">
              <i className="fas fa-bell me-2"></i>
              All Notifications ({notifications.length})
            </h5>
          </div>
          <div className="card-body p-0">
            <div className="list-group list-group-flush">
              {notifications.map((notification, index) => (
                <div
                  key={notification.id || index}
                  className="list-group-item px-4 py-3"
                >
                  <div className="d-flex justify-content-between align-items-start">
                    <div className="flex-grow-1">
                      <h6 className="mb-1">
                        {notification.title}
                        {!notification.read && (
                          <span className="badge bg-primary ms-2">New</span>
                        )}
                      </h6>
                      <p className="mb-2 text-muted">{notification.message}</p>
                      <small className="text-muted">
                        <i className="fas fa-calendar me-1"></i>
                        {new Date(notification.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </small>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;