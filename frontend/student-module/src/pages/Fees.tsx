import React, { useEffect, useState } from 'react';
import { dashboardService } from '../services/api';
import { Fee } from '../types';
import './Fees.css';

const Fees: React.FC = () => {
  const [fees, setFees] = useState<Fee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchFees = async () => {
      try {
        const data = await dashboardService.getFees();
        setFees(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load fees data');
      } finally {
        setLoading(false);
      }
    };

    fetchFees();
  }, []);

  const getStatusBadge = (status: string, pendingAmount: number) => {
    if (pendingAmount === 0) {
      return <span className="badge bg-success">Paid</span>;
    } else if (pendingAmount > 0) {
      return <span className="badge bg-danger">Pending</span>;
    }
    return <span className="badge bg-secondary">{status}</span>;
  };

  const totalPendingAmount = fees.reduce((sum, fee) => sum + fee.pending_amount, 0);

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
    <div className="fees-container">
      <div className="main-content">
        <div className="container">
          <div className="page-header">
            <h1 className="page-title">Fee Information</h1>
            <p className="page-description">Track your fee payments and outstanding amounts with detailed breakdowns</p>
          </div>

          {/* Fee Summary Cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-icon">
                  <i className="fas fa-receipt"></i>
                </div>
                <div className="stat-info">
                  <div className="stat-label">Fee Records</div>
                  <div className="stat-value">{fees.length}</div>
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-icon">
                  <i className="fas fa-rupee-sign"></i>
                </div>
                <div className="stat-info">
                  <div className="stat-label">Total Amount</div>
                  <div className="stat-value">₹{fees.reduce((sum, fee) => sum + fee.total_amount, 0)}</div>
                </div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-icon">
                  <i className="fas fa-exclamation-triangle"></i>
                </div>
                <div className="stat-info">
                  <div className="stat-label">Pending Amount</div>
                  <div className="stat-value">₹{totalPendingAmount}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Fee Records Table */}
          <div className="data-card">
            <div className="details-header">
              <h2 className="details-title">Fee Details</h2>
            </div>
            <div className="details-content">
              {fees.length > 0 ? (
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Semester & Year</th>
                        <th>Fee Breakdown</th>
                        <th>Total Amount</th>
                        <th>Pending Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fees.map((fee, index) => (
                        <tr key={fee._id || index} className="data-row">
                          <td>
                            <div className="academic-info">
                              <div className="department-badge">{fee.semester}</div>
                              <div className="academic-year">{fee.year}</div>
                            </div>
                          </td>
                          <td>
                            <div className="fee-breakdown">
                              <div>Tuition: ₹{fee.tuition_fee}</div>
                              <div>Lab: ₹{fee.lab_fee}</div>
                              <div>Library: ₹{fee.library_fee}</div>
                              <div>Other: ₹{fee.other_fees}</div>
                            </div>
                          </td>
                          <td>
                            <strong>₹{fee.total_amount}</strong>
                          </td>
                          <td>
                            <strong className={fee.pending_amount > 0 ? 'text-danger' : 'text-success'}>
                              ₹{fee.pending_amount}
                            </strong>
                          </td>
                          <td>{getStatusBadge(fee.status, fee.pending_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">
                    <i className="fas fa-receipt" style={{ fontSize: '2rem', color: 'white' }}></i>
                    <div className="empty-badge">
                      <i className="fas fa-info" style={{ fontSize: '0.75rem', color: 'white' }}></i>
                    </div>
                  </div>
                  <h3 className="empty-title">No Fee Records</h3>
                  <p className="empty-message">
                    Your fee records will appear here once they are processed. Contact the accounts department for any queries.
                  </p>
                </div>
              )}
            </div>
          </div>

          {totalPendingAmount > 0 && (
            <div className="pending-section">
              <div className="pending-header">
                <div className="pending-title-group">
                  <div className="pending-icon">
                    <i className="fas fa-exclamation-triangle" style={{ fontSize: '1.5rem', color: 'white' }}></i>
                  </div>
                  <div className="pending-text">
                    <h3 className="pending-title">Payment Reminder</h3>
                    <p className="pending-subtitle">Outstanding fees require immediate attention</p>
                  </div>
                </div>
                <div className="pending-stats">
                  <div className="stats-badge">
                    <span className="stats-number">₹{totalPendingAmount}</span> Pending
                  </div>
                  <div className="stats-indicator">
                    <i className="fas fa-arrow-up" style={{ fontSize: '0.75rem', color: '#ef4444' }}></i>
                  </div>
                </div>
              </div>
              <div className="data-card">
                <div className="details-content">
                  <p style={{ margin: 0, color: '#6b7280', lineHeight: '1.6' }}>
                    You have outstanding fees amounting to <strong style={{ color: '#ef4444' }}>₹{totalPendingAmount}</strong>.
                    Please contact the accounts department for payment details and avoid any late payment penalties.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Fees;