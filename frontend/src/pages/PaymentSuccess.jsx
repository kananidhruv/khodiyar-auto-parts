import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';

export default function PaymentSuccess() {
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const isCod = params.get('cod') === 'true';
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return;
    api.get(`/orders/${orderId}`)
      .then(({ data }) => setOrder(data))
      .catch(() => setError('Could not load order details.'));
  }, [orderId]);

  return (
    <div className="container" style={{ maxWidth: 640 }}>
      <div className="card" style={{ textAlign: 'center', marginTop: 36 }}>
        <div style={{ fontSize: 52 }}>✅</div>
        <h1 style={{ color: 'var(--green)', margin: '8px 0' }}>{isCod ? 'Order Placed Successfully!' : 'Payment Successful!'}</h1>
        <p className="text-muted">
          {isCod
            ? 'Your Cash on Delivery order is confirmed. Please keep the exact amount ready at delivery.'
            : 'Your payment was verified on the server and your order is confirmed.'}
        </p>
        {error && <div className="alert alert-error">{error}</div>}
        {order && (
          <div style={{ textAlign: 'left', margin: '18px 0' }}>
            <ul className="spec-list">
              <li><strong>Order Number</strong><span>{order.orderNumber}</span></li>
              <li><strong>Total Amount</strong><span>₹{order.totalAmount}</span></li>
              <li><strong>Payment Method</strong><span>{order.paymentMethod}</span></li>
              <li><strong>Payment Status</strong><span>{order.paymentStatus}</span></li>
              <li><strong>Order Status</strong><span>{order.orderStatus}</span></li>
              {order.payment?.razorpayPaymentId && <li><strong>Transaction ID</strong><span>{order.payment.razorpayPaymentId}</span></li>}
            </ul>
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          {orderId && <Link to={`/orders/${orderId}`} className="btn">View Order &amp; Invoice</Link>}
          <Link to="/orders" className="btn btn-secondary">My Orders</Link>
          <Link to="/products" className="btn btn-outline">Continue Shopping</Link>
        </div>
      </div>
    </div>
  );
}
