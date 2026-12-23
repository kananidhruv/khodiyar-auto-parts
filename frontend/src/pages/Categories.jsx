import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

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

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/products')])
      .then(([catRes, prodRes]) => {
        setCategories(catRes.data);
        const map = {};
        prodRes.data.products.forEach((p) => {
          const key = p.categoryName || p.category?.name;
          map[key] = (map[key] || 0) + 1;
        });
        setCounts(map);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container">
      <h1 className="page-title">Product Categories</h1>
      <p className="section-subtitle">Browse two-wheeler spare parts by category</p>
      {loading ? (
        <p className="text-muted">Loading categories...</p>
      ) : (
        <div className="grid grid-4">
          {categories.map((cat) => (
            <Link key={cat._id} to={`/products?category=${encodeURIComponent(cat.name)}`} className="category-card">
              <div className="category-icon">{categoryIcons[cat.name] || '🔧'}</div>
              <h3>{cat.name}</h3>
              {cat.description && <p>{cat.description}</p>}
              <p style={{ marginTop: 8, color: 'var(--orange-dark)', fontWeight: 600 }}>
                {counts[cat.name] || 0} product{counts[cat.name] === 1 ? '' : 's'} →
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
