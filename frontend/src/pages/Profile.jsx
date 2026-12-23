import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const emptyAddress = { label: 'Home', fullName: '', phone: '', email: '', line1: '', line2: '', city: '', state: '', pincode: '', isDefault: false };

export default function Profile() {
  const { user, updateProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [address, setAddress] = useState({ ...emptyAddress });
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!user) { navigate('/login?redirect=/profile'); return; }
    setProfileForm({ name: user.name || '', email: user.email || '', phone: user.phone || '', password: '' });
  }, [user, navigate]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    const payload = { name: profileForm.name, email: profileForm.email, phone: profileForm.phone };
    if (profileForm.password) payload.password = profileForm.password;
    const res = await updateProfile(payload);
    if (!res.ok) return setErr(res.message);
    setProfileForm((p) => ({ ...p, password: '' }));
    setMsg('Profile updated successfully.');
  };

  const saveAddress = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      const payload = { ...address, fullName: address.fullName || user.name, phone: address.phone || user.phone, email: address.email || user.email };
      // Remove empty _id
      delete payload._id;
      if (editingAddressId) await api.put(`/auth/address/${editingAddressId}`, payload);
      else await api.post('/auth/address', payload);
      await refreshProfile();
      setAddress({ ...emptyAddress });
      setEditingAddressId(null);
      setMsg('Address saved.');
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  };

  const startEdit = (addr) => {
    setEditingAddressId(addr._id);
    setAddress({ ...emptyAddress, ...addr });
    setTab('addresses');
    window.scrollTo(0, 0);
  };

  const removeAddress = async (id) => {
    if (!window.confirm('Delete this saved address?')) return;
    setErr('');
    try {
      await api.delete(`/auth/address/${id}`);
      await refreshProfile();
      setMsg('Address deleted.');
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  };

  if (!user) return null;

  return (
    <div className="container">
      <h1 className="page-title">My Profile</h1>
      <p className="section-subtitle">Manage your account details and saved delivery addresses</p>
      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      <div className="tabs">
        <button className={`tab ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>Profile Details</button>
        <button className={`tab ${tab === 'addresses' ? 'active' : ''}`} onClick={() => setTab('addresses')}>Saved Addresses ({(user.addresses || []).length})</button>
      </div>

      {tab === 'profile' && (
        <div className="card" style={{ maxWidth: 560 }}>
          <form onSubmit={saveProfile}>
            <div className="form-group">
              <label>Full Name</label>
              <input className="form-control" required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Email</label>
                <input type="email" className="form-control" required value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Mobile Number</label>
                <input className="form-control" required value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>New Password (leave blank to keep current)</label>
              <input type="password" className="form-control" minLength={6} value={profileForm.password} onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} />
            </div>
            <button className="btn">Save Profile</button>
          </form>
          {user.role === 'admin' && (
            <p style={{ marginBottom: 0, marginTop: 14 }}>
              <Link to="/admin" className="btn btn-dark btn-sm">Go to Admin Dashboard</Link>
            </p>
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-2">
          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>
              {editingAddressId ? 'Edit Address' : 'Add New Address'}
            </h3>
            <form onSubmit={saveAddress}>
              <div className="form-row">
                <div className="form-group">
                  <label>Label</label>
                  <select className="form-control" value={address.label} onChange={(e) => setAddress({ ...address, label: e.target.value })}>
                    <option>Home</option><option>Work</option><option>Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Full Name *</label>
                  <input className="form-control" required value={address.fullName} onChange={(e) => setAddress({ ...address, fullName: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Mobile Number *</label>
                  <input className="form-control" required value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" className="form-control" value={address.email} onChange={(e) => setAddress({ ...address, email: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Address Line 1 *</label>
                <input className="form-control" required value={address.line1} onChange={(e) => setAddress({ ...address, line1: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Address Line 2</label>
                <input className="form-control" value={address.line2} onChange={(e) => setAddress({ ...address, line2: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>City *</label>
                  <input className="form-control" required value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>State *</label>
                  <input className="form-control" required value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>PIN Code *</label>
                <input className="form-control" required pattern="[0-9]{6}" maxLength={6} value={address.pincode} onChange={(e) => setAddress({ ...address, pincode: e.target.value })} />
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}>
                <input type="checkbox" checked={address.isDefault} onChange={(e) => setAddress({ ...address, isDefault: e.target.checked })} />
                Set as default address
              </label>
              <button className="btn">{editingAddressId ? 'Update Address' : 'Save Address'}</button>
              {editingAddressId && (
                <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={() => { setEditingAddressId(null); setAddress({ ...emptyAddress }); }}>
                  Cancel
                </button>
              )}
            </form>
          </div>
          <div>
            {(user.addresses || []).length === 0 && <div className="card text-muted">No saved addresses yet.</div>}
            {(user.addresses || []).map((a) => (
              <div className="card" key={a._id} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{a.label || 'Address'} {a.isDefault && <span className="badge badge-paid">Default</span>}</strong>
                  <div>
                    <button className="btn btn-sm btn-secondary" onClick={() => startEdit(a)}>Edit</button>{' '}
                    <button className="btn btn-sm btn-danger" onClick={() => removeAddress(a._id)}>Delete</button>
                  </div>
                </div>
                <p style={{ margin: '8px 0 0', fontSize: 14 }}>
                  {a.fullName}<br />
                  {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
                  {a.city}, {a.state} - {a.pincode}<br />
                  Phone: {a.phone}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
