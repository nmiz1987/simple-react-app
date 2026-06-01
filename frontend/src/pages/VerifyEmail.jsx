import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../utils/api';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState('verifying'); // 'verifying' | 'success' | 'error'
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setMessage('No verification token found.'); return; }
    api.get(`/auth/verify-email?token=${token}`)
      .then(({ data }) => { setStatus('success'); setMessage(data.message); })
      .catch((err) => { setStatus('error'); setMessage(err.response?.data?.message || 'Verification failed.'); });
  }, [token]);

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        {status === 'verifying' && (
          <>
            <h1>Verifying…</h1>
            <p className="subtitle">Please wait while we verify your email.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '.5rem' }}>✓</div>
            <h1>Email verified!</h1>
            <p className="subtitle">{message}</p>
            <Link to="/login" className="btn btn-primary" style={{ display: 'inline-block', marginTop: '1rem', width: 'auto', padding: '.65rem 2rem' }}>
              Go to login
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '.5rem' }}>✗</div>
            <h1>Verification failed</h1>
            <p className="subtitle">{message}</p>
            <div className="link-row" style={{ marginTop: '1rem' }}>
              <Link to="/resend-verification">Resend verification email</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
