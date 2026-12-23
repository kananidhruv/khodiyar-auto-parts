import { Link } from 'react-router-dom';
import { store, callUrl, whatsappUrl, directionsUrl } from '../utils/store';

const { phoneDisplay, email, address, name } = store;

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="grid grid-4">
          <div>
            <h4>{name}</h4>
            <p style={{ margin: 0, fontSize: 14 }}>
              Two-wheeler spare parts and accessories for bikes and scooters across India.
              Simple ordering, secure online payment and Cash on Delivery.
            </p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <Link to="/products">All Products</Link>
            <Link to="/categories">Categories</Link>
            <Link to="/about">About Us</Link>
            <Link to="/contact">Contact Us</Link>
            <Link to="/orders">My Orders</Link>
          </div>
          <div>
            <h4>Customer Policies</h4>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/shipping-policy">Shipping Policy</Link>
            <Link to="/return-refund-policy">Return &amp; Refund Policy</Link>
            <Link to="/terms">Terms and Conditions</Link>
          </div>
          <div>
            <h4>Business Information</h4>
            <p style={{ margin: '0 0 6px', fontSize: 14 }}>📍 {address}</p>
            <p style={{ margin: '0 0 6px', fontSize: 14 }}>📞 <a href={callUrl}>{phoneDisplay}</a></p>
            <p style={{ margin: '0 0 6px', fontSize: 14 }}>✉️ {email}</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              <a href={callUrl} style={{ color: '#f47c20', fontSize: 14, fontWeight: 600 }}>📞 Call Now</a>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" style={{ color: '#25d366', fontSize: 14, fontWeight: 600 }}>💬 WhatsApp</a>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#f47c20', fontSize: 14, fontWeight: 600 }}>🗺️ Directions</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} Khodiyar Auto Parts. All rights reserved.
          {' | '}Sample catalog only. Contact details are editable.
        </div>
      </div>
    </footer>
  );
}
