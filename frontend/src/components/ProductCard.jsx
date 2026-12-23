import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const inStock = product.stock > 0;

  const handleBuyNow = () => {
    addToCart(product, 1);
    window.location.href = '/checkout';
  };

  return (
    <div className="product-card">
      <Link to={`/product/${product._id}`}>
        <img className="product-img" src={product.image} alt={product.name} loading="lazy" />
      </Link>
      <div className="product-body">
        <span className="product-cat">{product.categoryName || product.category?.name}</span>
        <Link to={`/product/${product._id}`}>
          <h3 className="product-name">{product.name}</h3>
        </Link>
        <div className="product-meta">
          SKU: {product.sku} | HSN: {product.hsnCode}
        </div>
        <div className="product-meta">
          Fits: {(product.compatibleModels || []).slice(0, 2).join(', ') || 'Universal'}
        </div>
        <div>
          <span className="price">₹{product.price}</span>
          {product.mrp > product.price && <span className="mrp">₹{product.mrp}</span>}
        </div>
        <span className={`badge ${inStock ? 'badge-in' : 'badge-out'}`}>
          {inStock ? `In Stock (${product.stock})` : 'Out of Stock'}
        </span>
        <div className="product-actions">
          <button
            className="btn btn-sm"
            disabled={!inStock}
            onClick={() => addToCart(product, 1)}
          >
            Add to Cart
          </button>
          <button
            className="btn btn-sm btn-outline"
            disabled={!inStock}
            onClick={handleBuyNow}
          >
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}
