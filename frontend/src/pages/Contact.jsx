import { useState } from 'react';
import { store, callUrl, whatsappUrl, directionsUrl } from '../utils/store';

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });

  return (
    <div className="container">
      <h1 className="page-title">Contact Us</h1>
      <p className="section-subtitle">Have a question about a spare part or your order? Get in touch.</p>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Business Information</h3>
          <ul className="spec-list">
            <li><strong>Store Name</strong><span>{store.name}</span></li>
            <li><strong>Address</strong><span>{store.address}</span></li>
            <li><strong>Phone</strong><span><a href={callUrl} style={{ color: 'var(--orange-dark)', fontWeight: 600 }}>{store.phoneDisplay}</a></span></li>
            <li><strong>Email</strong><span>{store.email}</span></li>
            <li><strong>WhatsApp</strong><span>{store.phoneDisplay}</span></li>
            <li><strong>Business Hours</strong><span>Mon – Sat, 10:00 AM – 7:00 PM (placeholder)</span></li>
          </ul>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <a className="btn" href={callUrl}>📞 Call Now</a>
            <a className="btn btn-whatsapp" href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
              💬 WhatsApp Inquiry
            </a>
            <a className="btn btn-dark" href={directionsUrl} target="_blank" rel="noopener noreferrer">
              🗺️ Google Maps Directions
            </a>
          </div>

          <div className="alert alert-info" style={{ fontSize: 13, marginBottom: 0 }}>
            Contact details are editable in <code>frontend/.env</code> and <code>backend/.env</code>.
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Send an Enquiry</h3>
          {sent && <div className="alert alert-success">Thank you! Your message has been noted. Please call or WhatsApp us for an immediate reply.</div>}
          <form onSubmit={(e) => { e.preventDefault(); setSent(true); setForm({ name: '', phone: '', email: '', message: '' }); }}>
            <div className="form-group">
              <label>Your Name *</label>
              <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Mobile Number *</label>
                <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Message (bike model / part name) *</label>
              <textarea className="form-control" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            <button className="btn">Send Message</button>
          </form>
          <p className="text-muted" style={{ fontSize: 12, marginBottom: 0 }}>
            For an immediate response, use the Call Now or WhatsApp Inquiry buttons.
          </p>
        </div>
      </div>
    </div>
  );
}
