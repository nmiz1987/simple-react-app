import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

export default function ResendVerification() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const { data } = await api.post('/auth/resend-verification', { email });
      setStatus({ type: 'success', msg: data.message });
    } catch (err) {
      setStatus({ type: 'error', msg: err.response?.data?.message || 'Request failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>Resend verification</h1>
        <p className="subtitle">Enter your email to receive a new verification link.</p>

        {status && <div className={`alert alert-${status.type}`}>{status.msg}</div>}

        <form onSubmit={submit} noValidate>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Sending…' : 'Send link'}
          </button>
        </form>

        <div className="link-row">
          <Link to="/login">Back to login</Link>
        </div>
      </div>
    </div>
  );
}
