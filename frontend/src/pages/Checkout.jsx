import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { calcTotalsClient } from '../utils/format';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function Checkout() {
  const { user } = useAuth();
  const { cartItems, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '', phone: '', email: '', line1: '', line2: '', city: '', state: '', pincode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('Razorpay');
  const [publicConfig, setPublicConfig] = useState({ codEnabled: true });
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    api.get('/config/public').then(({ data }) => setPublicConfig(data)).catch(() => {});
    if (user) {
      const defaultAddr = (user.addresses || []).find((a) => a.isDefault) || user.addresses?.[0];
      setForm({
        fullName: defaultAddr?.fullName || user.name || '',
        phone: defaultAddr?.phone || user.phone || '',
        email: defaultAddr?.email || user.email || '',
        line1: defaultAddr?.line1 || '',
        line2: defaultAddr?.line2 || '',
        city: defaultAddr?.city || '',
        state: defaultAddr?.state || '',
        pincode: defaultAddr?.pincode || '',
      });
    }
  }, [user]);

  const totals = calcTotalsClient(subtotal);
  const change = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleRazorpay = async (data) => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setError('Could not load Razorpay checkout. Check your internet connection.');
      return;
    }

    const options = {
      key: data.razorpay.keyId,
      amount: data.razorpay.amount,
      currency: data.razorpay.currency,
      name: data.razorpay.name,
      description: data.razorpay.description,
      order_id: data.razorpay.orderId,
      prefill: data.razorpay.prefill,
      theme: { color: '#123456' },
      handler: async (response) => {
        try {
          await api.post('/orders/verify-payment', {
            orderId: data.order._id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          clearCart();
          navigate(`/payment-success?orderId=${data.order._id}`);
        } catch (err) {
          // Verification failed - mark order payment failed and redirect
          await api.post('/orders/payment-failed', {
            orderId: data.order._id,
            reason: getErrorMessage(err),
          }).catch(() => {});
          navigate(`/payment-failure?orderId=${data.order._id}&reason=${encodeURIComponent(getErrorMessage(err))}`);
        }
      },
      modal: {
        ondismiss: async () => {
          await api.post('/orders/payment-failed', {
            orderId: data.order._id,
            reason: 'Payment cancelled by customer',
          }).catch(() => {});
          navigate(`/payment-failure?orderId=${data.order._id}&reason=Payment cancelled`);
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', async (resp) => {
      const reason = resp?.error?.description || 'Payment failed';
      await api.post('/orders/payment-failed', {
        orderId: data.order._id,
        reason,
        razorpay_order_id: data.razorpay.orderId,
      }).catch(() => {});
      navigate(`/payment-failure?orderId=${data.order._id}&reason=${encodeURIComponent(reason)}`);
    });
    rzp.open();
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login?redirect=/checkout');
      return;
    }
    if (cartItems.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    setError('');
    setPlacing(true);
    try {
      const { data } = await api.post('/orders', {
        items: cartItems.map((i) => ({ product: i._id, qty: i.qty })),
        shippingAddress: form,
        paymentMethod,
      });
      if (paymentMethod === 'COD') {
        clearCart();
        navigate(`/payment-success?orderId=${data.order._id}&cod=true`);
      } else {
        await handleRazorpay(data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPlacing(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="container">
        <h1 className="page-title">Checkout</h1>
        <div className="empty-state card">
          <h2>Nothing to checkout</h2>
          <p>Your cart is empty.</p>
          <Link to="/products" className="btn">Shop Products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">Checkout</h1>
      <p className="section-subtitle">Enter your delivery details and choose a payment option</p>

      {!user && (
        <div className="alert alert-info">
          Please <Link to="/login?redirect=/checkout" style={{ fontWeight: 700 }}>Login</Link> or{' '}
          <Link to="/register?redirect=/checkout" style={{ fontWeight: 700 }}>Register</Link> to place your order.
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={placeOrder} className="cart-layout">
        <div>
          <div className="card" style={{ marginBottom: 18 }}>
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Delivery Details</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input className="form-control" required value={form.fullName} onChange={change('fullName')} />
              </div>
              <div className="form-group">
                <label>Mobile Number *</label>
                <input className="form-control" required pattern="[0-9+\-\s]{10,15}" value={form.phone} onChange={change('phone')} />
              </div>
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" className="form-control" value={form.email} onChange={change('email')} />
            </div>
            <div className="form-group">
              <label>Complete Delivery Address (House / Shop No., Street, Landmark) *</label>
              <input className="form-control" required value={form.line1} onChange={change('line1')} />
            </div>
            <div className="form-group">
              <label>Address Line 2 (optional)</label>
              <input className="form-control" value={form.line2} onChange={change('line2')} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>City *</label>
                <input className="form-control" required value={form.city} onChange={change('city')} />
              </div>
              <div className="form-group">
                <label>State *</label>
                <input className="form-control" required value={form.state} onChange={change('state')} />
              </div>
            </div>
            <div className="form-group">
              <label>PIN Code *</label>
              <input className="form-control" required pattern="[0-9]{6}" maxLength={6} value={form.pincode} onChange={change('pincode')} />
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Payment Option</h3>
            <label className={`payment-option ${paymentMethod === 'Razorpay' ? 'selected' : ''}`}>
              <input type="radio" name="payment" checked={paymentMethod === 'Razorpay'} onChange={() => setPaymentMethod('Razorpay')} />
              <div>
                <strong>Pay Online with Razorpay</strong>
                <div className="text-muted" style={{ fontSize: 13 }}>
                  UPI, Debit Card, Credit Card, Net Banking. Payment is verified on the server before your order is confirmed.
                </div>
              </div>
            </label>

            {publicConfig.codEnabled && (
              <label className={`payment-option ${paymentMethod === 'COD' ? 'selected' : ''}`}>
                <input type="radio" name="payment" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
                <div>
                  <strong>Cash on Delivery (COD)</strong>
                  <div className="text-muted" style={{ fontSize: 13 }}>Pay in cash when your order arrives.</div>
                </div>
              </label>
            )}
            <p className="text-muted" style={{ fontSize: 12, marginBottom: 0 }}>
              Razorpay test mode keys are used initially. No secrets are stored in frontend code.
            </p>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Order Summary</h3>
          {cartItems.map((item) => (
            <div key={item._id} className="summary-row" style={{ fontSize: 13 }}>
              <span>{item.name} × {item.qty}</span>
              <span>₹{item.price * item.qty}</span>
            </div>
          ))}
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />
          <div className="summary-row"><span>Subtotal</span><span>₹{totals.subtotal}</span></div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>{totals.shipping === 0 ? 'FREE' : `₹${totals.shipping}`}</span>
          </div>
          <div className="summary-row"><span>GST (18%)</span><span>₹{totals.tax}</span></div>
          <div className="summary-row total"><span>Payable Amount</span><span>₹{totals.total}</span></div>
          <button className="btn" style={{ width: '100%', marginTop: 12 }} disabled={placing || !user}>
            {placing ? 'Processing...' : paymentMethod === 'COD' ? 'Place Order (COD)' : `Pay ₹${totals.total} with Razorpay`}
          </button>
          <p className="text-muted" style={{ fontSize: 12, marginBottom: 0 }}>
            Prices, taxes and shipping are recalculated securely on the server.
          </p>
        </div>
      </form>
    </div>
  );
}
