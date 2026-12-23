import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      return setError('Passwords do not match');
    }
    setSubmitting(true);
    const res = await register({
      name: form.name,
      email: form.email,
      phone: form.phone,
      password: form.password,
    });
    setSubmitting(false);
    if (!res.ok) return setError(res.message);
    navigate(params.get('redirect') || '/profile');
  };

  const change = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  return (
    <div className="container" style={{ maxWidth: 460 }}>
      <h1 className="page-title">Create Account</h1>
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name *</label>
            <input className="form-control" required value={form.name} onChange={change('name')} />
          </div>
          <div className="form-group">
            <label>Email Address *</label>
            <input type="email" className="form-control" required value={form.email} onChange={change('email')} />
          </div>
          <div className="form-group">
            <label>Mobile Number *</label>
            <input className="form-control" required pattern="[0-9+\-\s]{10,15}" value={form.phone} onChange={change('phone')} />
          </div>
          <div className="form-group">
            <label>Password * (minimum 6 characters)</label>
            <input type="password" className="form-control" minLength={6} required value={form.password} onChange={change('password')} />
          </div>
          <div className="form-group">
            <label>Confirm Password *</label>
            <input type="password" className="form-control" minLength={6} required value={form.confirm} onChange={change('confirm')} />
          </div>
          <button className="btn" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Creating account...' : 'Register'}
          </button>
        </form>
        <p style={{ marginBottom: 0, marginTop: 14, fontSize: 14 }}>
          Already registered? <Link to="/login" style={{ color: 'var(--orange-dark)', fontWeight: 600 }}>Login</Link>
        </p>
      </div>
    </div>
  );
}
