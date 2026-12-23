import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { calcTotalsClient } from '../utils/format';

export default function Cart() {
  const { cartItems, removeFromCart, updateQty, subtotal } = useCart();
  const totals = calcTotalsClient(subtotal);

  if (cartItems.length === 0) {
    return (
      <div className="container">
        <h1 className="page-title">Shopping Cart</h1>
        <div className="empty-state card">
          <h2>Your cart is empty</h2>
          <p>Add some two-wheeler parts to get started.</p>
          <Link to="/products" className="btn">Browse Products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">Shopping Cart</h1>
      <p className="section-subtitle">{cartItems.length} item type(s) in your cart</p>

      <div className="cart-layout">
        <div className="card">
          {cartItems.map((item) => (
            <div key={item._id} className="cart-item">
              <img src={item.image} alt={item.name} />
              <div className="cart-item-info">
                <Link to={`/product/${item._id}`} style={{ fontWeight: 600, color: 'var(--navy)' }}>
                  {item.name}
                </Link>
                <div className="text-muted" style={{ fontSize: 13 }}>SKU: {item.sku || '-'}</div>
                <div className="price" style={{ fontSize: 16 }}>₹{item.price} each</div>
                <div style={{ marginTop: 6 }}>
                  <button className="btn btn-sm btn-danger" onClick={() => removeFromCart(item._id)}>Remove</button>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="qty-controls">
                  <button onClick={() => updateQty(item._id, item.qty - 1)}>−</button>
                  <span>{item.qty}</span>
                  <button onClick={() => updateQty(item._id, item.qty + 1)} disabled={item.qty >= item.stock}>+</button>
                </div>
                <div style={{ fontWeight: 700, marginTop: 8 }}>₹{item.price * item.qty}</div>
              </div>
            </div>
          ))}
          <div style={{ marginTop: 14 }}>
            <Link to="/products" className="btn btn-sm btn-secondary">← Continue Shopping</Link>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Order Summary</h3>
          <div className="summary-row"><span>Subtotal</span><span>₹{totals.subtotal}</span></div>
          <div className="summary-row">
            <span>Shipping Charges</span>
            <span>{totals.shipping === 0 ? 'FREE' : `₹${totals.shipping}`}</span>
          </div>
          <div className="summary-row"><span>GST (18%)</span><span>₹{totals.tax}</span></div>
          <div className="summary-row total"><span>Total Payable</span><span>₹{totals.total}</span></div>
          <p className="text-muted" style={{ fontSize: 12 }}>
            Final amount is calculated on the server at checkout.
            Free shipping on orders above ₹{totals.freeAbove}.
          </p>
          <Link to="/checkout" className="btn" style={{ display: 'block', width: '100%' }}>Proceed to Checkout</Link>
        </div>
      </div>
    </div>
  );
}
