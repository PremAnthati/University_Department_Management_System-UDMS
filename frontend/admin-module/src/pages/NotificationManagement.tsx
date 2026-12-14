import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './NotificationManagement.css';

interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  recipientType: string;
  recipients: string[];
  status: string;
  priority: string;
  scheduledDate?: string;
  sentDate?: string;
  createdBy: {
    name: string;
    email: string;
  };
  createdAt: string;
}

const NotificationManagement: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'announcement',
    recipientType: 'all',
    recipients: [] as string[],
    priority: 'normal',
    scheduledDate: ''
  });

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data as Notification[]);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/notifications', formData);
      fetchNotifications();
      resetForm();
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  };

  const handleSendNow = async (notificationId: string) => {
    try {
      await api.post(`/notifications/${notificationId}/send`);
      fetchNotifications();
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      message: '',
      type: 'announcement',
      recipientType: 'all',
      recipients: [],
      priority: 'normal',
      scheduledDate: ''
    });
    setShowForm(false);
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'announcement': return 'type-announcement';
      case 'reminder': return 'type-reminder';
      case 'alert': return 'type-alert';
      case 'grade': return 'type-grade';
      case 'attendance': return 'type-attendance';
      default: return 'status-draft';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'priority-high';
      case 'normal': return 'priority-normal';
      case 'low': return 'priority-low';
      default: return 'priority-normal';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent': return 'status-sent';
      case 'scheduled': return 'status-scheduled';
      case 'draft': return 'status-draft';
      case 'failed': return 'status-failed';
      default: return 'status-draft';
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="student-management-container">
      {/* Advanced Navigation with Glassmorphism */}
      <nav className="glass-nav">
        <div className="nav-container">
          <div className="nav-content">
            <div className="nav-left">
              <div className="nav-logo-container">
                <div className="nav-logo">
                  <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div>
                  <h1 className="nav-title">
                    Notification Management
                  </h1>
                  <p className="nav-subtitle">Send and manage communications</p>
                </div>
              </div>
            </div>
            <div className="nav-right">
              <div className="nav-status">
                <div className="status-indicator"></div>
                <span>System Online</span>
              </div>
              <Link
                to="/dashboard"
                className="back-button"
              >
                ← Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <div className="content-wrapper">

          {/* Stats Overview Cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon pending">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="stat-number">{notifications.filter(n => n.status === 'sent').length}</h3>
              <p className="stat-label">Sent Notifications</p>
              <div className="stat-sublabel">Successfully delivered</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon approved">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="stat-number">{notifications.filter(n => n.status === 'scheduled').length}</h3>
              <p className="stat-label">Scheduled</p>
              <div className="stat-sublabel">Pending delivery</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon total">
                <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                </svg>
              </div>
              <h3 className="stat-number">{notifications.length}</h3>
              <p className="stat-label">Total Notifications</p>
              <div className="stat-sublabel">All communications</div>
            </div>
          </div>

          {/* Create Notification Form Modal */}
          {showForm && (
            <div className="modal-overlay" onClick={() => setShowForm(false)}>
              <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                  <h2 className="modal-title">Create New Notification</h2>
                  <button
                    onClick={() => setShowForm(false)}
                    className="modal-close"
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="form">
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Title</label>
                      <input
                        type="text"
                        className="input-field"
                        value={formData.title}
                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                        placeholder="Notification title"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Type</label>
                      <select
                        className="input-field"
                        value={formData.type}
                        onChange={(e) => setFormData({...formData, type: e.target.value})}
                      >
                        <option value="announcement">Announcement</option>
                        <option value="reminder">Reminder</option>
                        <option value="alert">Alert</option>
                        <option value="grade">Grade Update</option>
                        <option value="attendance">Attendance Notice</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Recipient Type</label>
                      <select
                        className="input-field"
                        value={formData.recipientType}
                        onChange={(e) => setFormData({...formData, recipientType: e.target.value})}
                      >
                        <option value="all">All Users</option>
                        <option value="students">Students Only</option>
                        <option value="faculty">Faculty Only</option>
                        <option value="specific">Specific Users</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Priority</label>
                      <select
                        className="input-field"
                        value={formData.priority}
                        onChange={(e) => setFormData({...formData, priority: e.target.value})}
                      >
                        <option value="low">Low</option>
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group full-width">
                    <label className="form-label">Message</label>
                    <textarea
                      className="input-field"
                      rows={4}
                      value={formData.message}
                      onChange={(e) => setFormData({...formData, message: e.target.value})}
                      placeholder="Notification message content"
                      required
                    />
                  </div>

                  <div className="form-group full-width">
                    <label className="form-label">Schedule Date (Optional)</label>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={formData.scheduledDate}
                      onChange={(e) => setFormData({...formData, scheduledDate: e.target.value})}
                    />
                    <p className="text-sm text-gray-500 mt-1">Leave empty to send immediately</p>
                  </div>

                  <div className="form-actions">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                    >
                      {formData.scheduledDate ? 'Schedule Notification' : 'Send Notification'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* All Notifications Section */}
          <div className="section">
            <div className="section-header">
              <div className="section-title-container">
                <div className="section-icon pending">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h2 className="section-title">
                    All Notifications
                  </h2>
                  <p className="section-subtitle">Complete overview of all sent and scheduled communications</p>
                </div>
              </div>
              <div className="section-badge">
                {notifications.length} total notifications
              </div>
            </div>

            <div className="table-container">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="text-left">Notification Details</th>
                      <th className="text-left">Type & Recipients</th>
                      <th className="text-left">Status & Priority</th>
                      <th className="text-left">Timing</th>
                      <th className="text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notifications.map((notification, index) => (
                      <tr key={notification._id} style={{ animationDelay: `${index * 0.1}s` }}>
                        <td>
                          <div className="student-info">
                            <div className="student-avatar pending">
                              {notification.title.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="student-name">{notification.title}</div>
                              <div className="student-email">{notification.message.substring(0, 50)}...</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="academic-info">
                            <div className="student-id">{notification.type.charAt(0).toUpperCase() + notification.type.slice(1)}</div>
                            <div className="student-department">{notification.recipientType.charAt(0).toUpperCase() + notification.recipientType.slice(1)}</div>
                          </div>
                        </td>
                        <td>
                          <div className="academic-info">
                            <span className={`status-badge ${notification.status === 'sent' ? 'approved' : notification.status === 'scheduled' ? 'pending' : 'default'}`}>
                              {notification.status.charAt(0).toUpperCase() + notification.status.slice(1)}
                            </span>
                            <div className="student-year">{notification.priority.charAt(0).toUpperCase() + notification.priority.slice(1)} Priority</div>
                          </div>
                        </td>
                        <td>
                          <div className="academic-info">
                            <div className="student-id">Created: {new Date(notification.createdAt).toLocaleDateString()}</div>
                            {notification.sentDate && (
                              <div className="student-department">Sent: {new Date(notification.sentDate).toLocaleDateString()}</div>
                            )}
                            {notification.scheduledDate && (
                              <div className="student-year">Scheduled: {new Date(notification.scheduledDate).toLocaleDateString()}</div>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="action-buttons">
                            {notification.status === 'draft' && (
                              <button
                                onClick={() => handleSendNow(notification._id)}
                                className="action-btn approve"
                              >
                                📤 Send Now
                              </button>
                            )}
                            {notification.status === 'scheduled' && (
                              <button
                                onClick={() => {/* Handle cancel */}}
                                className="action-btn reject"
                              >
                                ❌ Cancel
                              </button>
                            )}
                            {notification.status === 'sent' && (
                              <span className="text-sm text-gray-500">Delivered</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {notifications.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="empty-state-title">No Notifications Yet</h3>
                <p className="empty-state-description">Start by creating your first notification to communicate with students and faculty.</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="back-button"
                >
                  Create First Notification
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default NotificationManagement;