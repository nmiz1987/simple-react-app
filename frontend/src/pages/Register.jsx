import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [status, setStatus] = useState(null); // { type: 'error'|'success', msg }
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      return setStatus({ type: 'error', msg: 'Passwords do not match' });
    }
    setLoading(true);
    setStatus(null);
    try {
      await register(form.name, form.email, form.password);
      setDone(true);
    } catch (err) {
      setStatus({ type: 'error', msg: err.response?.data?.message || 'Registration failed' });
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <h1>Check your email</h1>
          <p className="subtitle">
            We sent a verification link to <strong>{form.email}</strong>. Click it to activate your account.
          </p>
          <div className="link-row">
            <Link to="/login">Back to login</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>Create an account</h1>
        <p className="subtitle">Sign up to get started</p>

        {status && <div className={`alert alert-${status.type}`}>{status.msg}</div>}

        <form onSubmit={submit} noValidate>
          <div className="form-group">
            <label>Full name</label>
            <input type="text" value={form.name} onChange={set('name')} required autoFocus />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={form.email} onChange={set('email')} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={form.password} onChange={set('password')} required />
            <small style={{ color: '#94a3b8', fontSize: '.8rem' }}>
              Min 8 chars, uppercase, lowercase, and a number.
            </small>
          </div>
          <div className="form-group">
            <label>Confirm password</label>
            <input type="password" value={form.confirm} onChange={set('confirm')} required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <div className="link-row">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
