import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { store, callUrl, whatsappUrl, directionsUrl } from '../utils/store';

const categoryIcons = {
  'Rubber Parts': '🛞',
  'Bike Accessories': '🏍️',
  'Scooter Accessories': '🛵',
  'Engine Parts': '⚙️',
  'Electrical Parts': '💡',
  'Brake Parts': '🛑',
  'Clutch Parts': '🔩',
  'Cable Parts': '🔌',
};

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [catRes, featRes, latestRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products', { params: { featured: 'true', limit: 8 } }),
          api.get('/products', { params: { limit: 8, sort: 'newest' } }),
        ]);
        setCategories(catRes.data);
        setFeatured(featRes.data.products);
        setLatest(latestRes.data.products);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1>Genuine Two-Wheeler Parts, Delivered Across India</h1>
            <p>
              Handle grips, brakes, engine spares, electricals and more for your bike and scooter.
              Simple ordering, secure Razorpay payment and Cash on Delivery.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/products" className="btn">Shop Now</Link>
              <a className="btn btn-secondary" href={callUrl}>📞 Call Now</a>
              <a className="btn btn-whatsapp" href={whatsappUrl()} target="_blank" rel="noopener noreferrer">💬 WhatsApp Inquiry</a>
              <a className="btn btn-dark" href={directionsUrl} target="_blank" rel="noopener noreferrer">🗺️ Google Maps Directions</a>
            </div>
            <p style={{ marginTop: 14, fontSize: 14, color: '#e2eaf3' }}>
              📍 {store.address} &nbsp;|&nbsp; 📞 <a href={callUrl} style={{ color: '#fff', fontWeight: 700 }}>{store.phoneDisplay}</a>
            </p>
            <div className="sample-note">
              Demo catalog: sample products, placeholder images and editable prices. Not actual store inventory.
            </div>
          </div>
          <div className="hero-box">
            <div className="big">🏍️</div>
            <h3>{store.name}</h3>
            <p>Your one-stop shop for bike &amp; scooter spares</p>
            <p style={{ marginTop: 10 }}>✓ 8 Categories &nbsp; ✓ 20+ Sample Products &nbsp; ✓ Fast Support</p>
            <p style={{ marginTop: 12, fontSize: 14 }}>📞 {store.phoneDisplay}</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">Shop by Category</h2>
          <p className="section-subtitle">Find parts quickly by category</p>
          {loading ? (
            <p className="text-muted">Loading categories...</p>
          ) : (
            <div className="grid grid-4">
              {categories.map((cat) => (
                <Link key={cat._id} to={`/products?category=${encodeURIComponent(cat.name)}`} className="category-card">
                  <div className="category-icon">{categoryIcons[cat.name] || '🔧'}</div>
                  <h3>{cat.name}</h3>
                  {cat.description && <p>{cat.description}</p>}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-light">
        <div className="container">
          <h2 className="section-title">
            Featured Products
            <Link to="/products" className="btn btn-sm btn-outline">View All</Link>
          </h2>
          <p className="section-subtitle">Popular spare parts and accessories</p>
          <div className="grid grid-4">
            {featured.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
          {!loading && featured.length === 0 && <p className="text-muted">No featured products found.</p>}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">
            Latest Products
            <Link to="/products" className="btn btn-sm btn-outline">Shop Now</Link>
          </h2>
          <p className="section-subtitle">Recently added items</p>
          <div className="grid grid-4">
            {latest.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
          {!loading && latest.length === 0 && <p className="text-muted">No products found. Run the seed script to add sample data.</p>}
        </div>
      </section>

      <section className="section section-light">
        <div className="container">
          <h2 className="section-title">About Khodiyar Auto Parts</h2>
          <div className="grid grid-3">
            <div className="card">
              <h3 style={{ color: 'var(--navy)', marginTop: 0 }}>Quality Spares</h3>
              <p className="text-muted" style={{ marginBottom: 0 }}>
                Carefully selected two-wheeler parts for popular Indian bike and scooter models.
                Every product lists its compatible models and HSN code.
              </p>
            </div>
            <div className="card">
              <h3 style={{ color: 'var(--navy)', marginTop: 0 }}>Easy Ordering</h3>
              <p className="text-muted" style={{ marginBottom: 0 }}>
                Search by name, category or vehicle model. Add to cart, choose Razorpay or Cash on Delivery,
                and track your order online.
              </p>
            </div>
            <div className="card">
              <h3 style={{ color: 'var(--navy)', marginTop: 0 }}>Customer Support</h3>
              <p className="text-muted" style={{ marginBottom: 0 }}>
                Need help choosing the right part? Reach us by phone, email or WhatsApp.
                Contact details are editable placeholders in this demo.
              </p>
            </div>
          </div>
          <div style={{ marginTop: 20 }}>
            <Link to="/about" className="btn btn-secondary">Read More About Us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
