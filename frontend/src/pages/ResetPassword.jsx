import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: '', confirm: '' });
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      return setStatus({ type: 'error', msg: 'Passwords do not match' });
    }
    setLoading(true);
    setStatus(null);
    try {
      const { data } = await api.post('/auth/reset-password', { token, password: form.password });
      setStatus({ type: 'success', msg: data.message });
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setStatus({ type: 'error', msg: err.response?.data?.message || 'Reset failed' });
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <h1>Invalid link</h1>
          <p className="subtitle">This password reset link is invalid or has expired.</p>
          <div className="link-row"><Link to="/forgot-password">Request a new link</Link></div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>Set new password</h1>
        <p className="subtitle">Choose a strong password for your account.</p>

        {status && <div className={`alert alert-${status.type}`}>{status.msg}</div>}

        <form onSubmit={submit} noValidate>
          <div className="form-group">
            <label>New password</label>
            <input type="password" value={form.password} onChange={set('password')} required autoFocus />
            <small style={{ color: '#94a3b8', fontSize: '.8rem' }}>
              Min 8 chars, uppercase, lowercase, and a number.
            </small>
          </div>
          <div className="form-group">
            <label>Confirm new password</label>
            <input type="password" value={form.confirm} onChange={set('confirm')} required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading || status?.type === 'success'}>
            {loading ? 'Resetting…' : 'Reset password'}
          </button>
        </form>
      </div>
    </div>
  );
}
