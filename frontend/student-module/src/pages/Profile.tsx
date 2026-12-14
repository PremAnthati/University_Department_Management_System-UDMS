import React, { useState, useEffect } from 'react';
import { authService } from '../services/api';
import { Student } from '../types';
import './Profile.css';

const Profile: React.FC = () => {
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [activeTab, setActiveTab] = useState<'personal' | 'password'>('personal');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await authService.getProfile();
        setStudent(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const updatedStudent = await authService.updateProfile({
        name: student.name,
        phone: student.phone || undefined,
        dateOfBirth: student.dateOfBirth || undefined,
        address: student.address,
        emergencyContact: student.emergencyContact,
      });
      setStudent(updatedStudent);
      setSuccess('Profile updated successfully');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match');
      return;
    }

    if (newPassword.length < 10) {
      setError('New password must be at least 10 characters long');
      return;
    }

    setSaving(true);

    try {
      await authService.changePassword({
        currentPassword,
        newPassword
      });
      window.location.assign(`${process.env.PUBLIC_URL || '/student'}/login`);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (!student) return;

    const { name, value } = e.target;

    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setStudent({
        ...student,
        [parent]: {
          ...student[parent as keyof Student] as any,
          [child]: value
        }
      });
    } else {
      setStudent({
        ...student,
        [name]: name === 'year' ? parseInt(value) : value
      });
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-50">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="container">
        <div className="alert alert-danger">Failed to load profile data</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="mb-4">
        <h1>Profile Management</h1>
        <p className="text-muted">Manage your personal and account information</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="nav nav-tabs mb-4" role="tablist">
        <button className={`nav-link${activeTab === 'personal' ? ' active' : ''}`} id="personal-tab" type="button" role="tab" aria-controls="personal" aria-selected={activeTab === 'personal'} onClick={() => setActiveTab('personal')}>Personal Information</button>
        <button className={`nav-link${activeTab === 'password' ? ' active' : ''}`} id="password-tab" type="button" role="tab" aria-controls="password" aria-selected={activeTab === 'password'} onClick={() => setActiveTab('password')}>Change Password</button>
      </div>
      <div className="tab-content">
        <div className={`tab-pane fade${activeTab === 'personal' ? ' show active' : ''}`} id="personal" role="tabpanel" aria-labelledby="personal-tab">
          <div className="card">
            <div className="card-body">
              <form onSubmit={handleProfileUpdate}>
                <div className="row">
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        name="name"
                        value={student.name}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>

                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        className="form-control"
                        value={student.email}
                        disabled
                      />
                      <div className="form-text">
                        Email cannot be changed
                      </div>
                    </div>
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Student ID</label>
                      <input
                        type="text"
                        className="form-control"
                        value={student.studentId}
                        disabled
                      />
                      <div className="form-text">
                        Student ID cannot be changed
                      </div>
                    </div>
                  </div>

                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Phone</label>
                      <input
                        type="tel"
                        className="form-control"
                        name="phone"
                        value={student.phone || ''}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Date of Birth</label>
                      <input
                        type="date"
                        className="form-control"
                        name="dateOfBirth"
                        value={student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().split('T')[0] : ''}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>

                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Department</label>
                      <input
                        type="text"
                        className="form-control"
                        value={student.department}
                        disabled
                      />
                      <div className="form-text">
                        Department cannot be changed
                      </div>
                    </div>
                  </div>
                </div>

                {/* Address Section */}
                <h5 className="mb-3 mt-4">Address Information</h5>

                <div className="mb-3">
                  <label className="form-label">Street Address</label>
                  <input
                    type="text"
                    className="form-control"
                    name="address.street"
                    value={student.address?.street || ''}
                    onChange={handleInputChange}
                    disabled={saving}
                  />
                </div>

                <div className="row">
                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">City</label>
                      <input
                        type="text"
                        className="form-control"
                        name="address.city"
                        value={student.address?.city || ''}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">State</label>
                      <input
                        type="text"
                        className="form-control"
                        name="address.state"
                        value={student.address?.state || ''}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">ZIP Code</label>
                      <input
                        type="text"
                        className="form-control"
                        name="address.zipCode"
                        value={student.address?.zipCode || ''}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>
                </div>

                {/* Emergency Contact */}
                <h5 className="mb-3 mt-4">Emergency Contact</h5>

                <div className="row">
                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Contact Name</label>
                      <input
                        type="text"
                        className="form-control"
                        name="emergencyContact.name"
                        value={student.emergencyContact?.name || ''}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Relationship</label>
                      <input
                        type="text"
                        className="form-control"
                        name="emergencyContact.relationship"
                        value={student.emergencyContact?.relationship || ''}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="mb-3">
                      <label className="form-label">Contact Phone</label>
                      <input
                        type="tel"
                        className="form-control"
                        name="emergencyContact.phone"
                        value={student.emergencyContact?.phone || ''}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className={`tab-pane fade${activeTab === 'password' ? ' show active' : ''}`} id="password" role="tabpanel" aria-labelledby="password-tab">
          <div className="card">
            <div className="card-body">
              <form onSubmit={handlePasswordChange}>
                <div className="mb-3">
                  <label className="form-label">Current Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={currentPassword}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCurrentPassword(e.target.value)}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={newPassword}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewPassword(e.target.value)}
                    required
                    minLength={10}
                    disabled={saving}
                  />
                  <div className="form-text">
                    Must be at least 10 characters long
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={confirmNewPassword}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmNewPassword(e.target.value)}
                    required
                    disabled={saving}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                      Changing Password...
                    </>
                  ) : (
                    'Change Password'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
