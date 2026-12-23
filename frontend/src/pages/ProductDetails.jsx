import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useCart } from '../context/CartContext';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get(`/products/${id}`)
      .then(({ data }) => setProduct(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="container"><p className="text-muted">Loading product...</p></div>;
  if (error || !product) {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Product not found'}</div>
        <Link to="/products" className="btn">Back to Products</Link>
      </div>
    );
  }

  const inStock = product.stock > 0;
  const handleAdd = () => addToCart(product, qty);
  const handleBuyNow = () => {
    addToCart(product, qty);
    navigate('/checkout');
  };

  return (
    <div className="container">
      <p style={{ fontSize: 13, color: 'var(--muted)' }}>
        <Link to="/">Home</Link> / <Link to="/products">Products</Link> / {product.name}
      </p>
      <div className="detail-layout">
        <div className="detail-image">
          <img src={product.image} alt={product.name} />
        </div>
        <div>
          <span className="product-cat">{product.categoryName || product.category?.name}</span>
          <h1 style={{ margin: '4px 0 10px', color: 'var(--navy)' }}>{product.name}</h1>
          <div style={{ marginBottom: 12 }}>
            <span className="price" style={{ fontSize: 26 }}>₹{product.price}</span>
            {product.mrp > product.price && <span className="mrp">₹{product.mrp}</span>}
            <span style={{ marginLeft: 10, fontSize: 12, color: 'var(--muted)' }}>Inclusive of all taxes (GST extra at checkout as applicable)</span>
          </div>
          <span className={`badge ${inStock ? 'badge-in' : 'badge-out'}`} style={{ marginBottom: 14 }}>
            {inStock ? `In Stock (${product.stock} available)` : 'Out of Stock'}
          </span>

          <p>{product.description}</p>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', margin: '18px 0' }}>
            <div className="qty-controls">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={!inStock}>−</button>
              <span>{qty}</span>
              <button onClick={() => setQty((q) => Math.min(product.stock, q + 1))} disabled={!inStock || qty >= product.stock}>+</button>
            </div>
            <button className="btn" disabled={!inStock} onClick={handleAdd}>Add to Cart</button>
            <button className="btn btn-dark" disabled={!inStock} onClick={handleBuyNow}>Buy Now</button>
          </div>

          <div className="card" style={{ marginTop: 20 }}>
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Product Details</h3>
            <ul className="spec-list">
              <li><strong>SKU</strong><span>{product.sku}</span></li>
              <li><strong>HSN Code</strong><span>{product.hsnCode}</span></li>
              <li><strong>Category</strong><span>{product.categoryName || product.category?.name}</span></li>
              <li><strong>Brand</strong><span>{product.brand || 'Universal'}</span></li>
              <li><strong>Compatible Models</strong><span>{(product.compatibleModels || []).join(', ') || 'Universal fit'}</span></li>
              <li><strong>Stock</strong><span>{product.stock} units</span></li>
            </ul>
          </div>

          <div className="alert alert-info" style={{ fontSize: 13 }}>
            This is a sample catalog item with editable price and placeholder image. Please verify part compatibility with your vehicle before ordering.
          </div>
        </div>
      </div>
    </div>
  );
}
