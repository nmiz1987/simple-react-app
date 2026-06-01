import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useState } from 'react';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [resendStatus, setResendStatus] = useState(null);
  const [resending, setResending] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const resendVerification = async () => {
    setResending(true);
    setResendStatus(null);
    try {
      const { data } = await api.post('/auth/resend-verification', { email: user.email });
      setResendStatus({ type: 'success', msg: data.message });
    } catch (err) {
      setResendStatus({ type: 'error', msg: err.response?.data?.message || 'Failed to resend' });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="dashboard">
      <div className="nav">
        <h1>Dashboard</h1>
        <button className="btn btn-secondary" style={{ width: 'auto', padding: '.45rem 1.2rem' }} onClick={handleLogout}>
          Sign out
        </button>
      </div>

      {!user.isVerified && (
        <div className="alert alert-error" style={{ marginBottom: '1.2rem' }}>
          Your email is not verified.{' '}
          <button onClick={resendVerification} disabled={resending} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>
            {resending ? 'Sending…' : 'Resend verification email'}
          </button>
          {resendStatus && <div style={{ marginTop: '.4rem' }}>{resendStatus.msg}</div>}
        </div>
      )}

      <div className="dashboard-card">
        <h2>Your profile</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.7rem' }}>
          <div className="user-row">
            <span className="user-label">Name</span>
            <span className="user-value">{user.name}</span>
          </div>
          <div className="user-row">
            <span className="user-label">Email</span>
            <span className="user-value">{user.email}</span>
          </div>
          <div className="user-row">
            <span className="user-label">Status</span>
            <span className={`badge ${user.isVerified ? 'badge-green' : 'badge-yellow'}`}>
              {user.isVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>
        </div>
      </div>

      <div className="dashboard-card">
        <h2>Security</h2>
        <p style={{ color: '#64748b', fontSize: '.9rem', marginBottom: '1rem' }}>
          To change your password, sign out and use "Forgot password" on the login page.
        </p>
      </div>
    </div>
  );
}
