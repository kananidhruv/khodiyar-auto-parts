import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (!res.ok) return setError(res.message);
    const redirect = params.get('redirect');
    if (redirect) navigate(redirect);
    else navigate(res.user?.role === 'admin' || JSON.parse(localStorage.getItem('kap_user'))?.role === 'admin' ? '/admin' : '/');
  };

  return (
    <div className="container" style={{ maxWidth: 460 }}>
      <h1 className="page-title">Login</h1>
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" className="form-control" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="btn" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p style={{ marginBottom: 0, marginTop: 14, fontSize: 14 }}>
          New customer? <Link to="/register" style={{ color: 'var(--orange-dark)', fontWeight: 600 }}>Create an account</Link>
        </p>
        <div className="alert alert-info" style={{ fontSize: 12, marginBottom: 0 }}>
          Demo credentials after seeding:<br />
          Customer: customer@khodiyar.com / customer123<br />
          Admin: admin@khodiyar.com / admin123
        </div>
      </div>
    </div>
  );
}
