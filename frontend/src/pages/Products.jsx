import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [filtersMeta, setFiltersMeta] = useState({ models: [], minPrice: 0, maxPrice: 2000 });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(params.get('search') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [model, setModel] = useState(params.get('model') || '');
  const [minPrice, setMinPrice] = useState(params.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(params.get('maxPrice') || '');
  const [sort, setSort] = useState(params.get('sort') || 'newest');

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/products/meta/filters')])
      .then(([catRes, metaRes]) => {
        setCategories(catRes.data);
        setFiltersMeta(metaRes.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const query = {};
    if (search) query.search = search;
    if (category) query.category = category;
    if (model) query.model = model;
    if (minPrice) query.minPrice = minPrice;
    if (maxPrice) query.maxPrice = maxPrice;
    if (sort) query.sort = sort;

    setLoading(true);
    setError('');
    api.get('/products', { params: query })
      .then(({ data }) => setProducts(data.products))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, category, model, minPrice, maxPrice, sort]);

  const applyFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    if (key === 'search') setSearch(value);
    if (key === 'category') setCategory(value);
    if (key === 'model') setModel(value);
    if (key === 'minPrice') setMinPrice(value);
    if (key === 'maxPrice') setMaxPrice(value);
    if (key === 'sort') setSort(value);
  };

  const clearFilters = () => {
    setParams({}, { replace: true });
    setSearch('');
    setCategory('');
    setModel('');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
  };

  return (
    <div className="container">
      <h1 className="page-title">All Products</h1>
      <p className="section-subtitle">
        Search and filter sample two-wheeler spares by name, category, vehicle model and price.
      </p>

      <div className="card" style={{ marginBottom: 22 }}>
        <div className="filter-bar">
          <div>
            <label style={{ fontWeight: 600, fontSize: 13 }}>Search by name / SKU</label>
            <input
              className="form-control"
              placeholder="e.g. Handle Grip"
              value={search}
              onChange={(e) => { setSearch(e.target.value); }}
            />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 13 }}>Category</label>
            <select className="form-control" value={category} onChange={(e) => applyFilter('category', e.target.value)}>
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 13 }}>Vehicle Model</label>
            <select className="form-control" value={model} onChange={(e) => applyFilter('model', e.target.value)}>
              <option value="">All Models</option>
              {filtersMeta.models.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 13 }}>Min Price (₹)</label>
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="0"
              value={minPrice}
              onChange={(e) => { setMinPrice(e.target.value); }}
            />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 13 }}>Max Price (₹)</label>
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="2000"
              value={maxPrice}
              onChange={(e) => { setMaxPrice(e.target.value); }}
            />
          </div>
          <div>
            <label style={{ fontWeight: 600, fontSize: 13 }}>Sort by Price</label>
            <select className="form-control" value={sort} onChange={(e) => applyFilter('sort', e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>
        <div style={{ marginTop: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-sm btn-secondary" onClick={clearFilters}>Clear Filters</button>
          <span className="text-muted" style={{ fontSize: 13 }}>
            Showing {products.length} product{products.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="text-muted">Loading products...</p>
      ) : products.length > 0 ? (
        <div className="grid grid-4">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      ) : (
        <div className="empty-state card">
          <h2>No products found</h2>
          <p>Try changing your search or filters.</p>
          <button className="btn" onClick={clearFilters}>Show All Products</button>
        </div>
      )}
    </div>
  );
}
