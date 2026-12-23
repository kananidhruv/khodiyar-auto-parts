import { Link, useSearchParams } from 'react-router-dom';

export default function PaymentFailure() {
  const [params] = useSearchParams();
  const reason = params.get('reason') || 'Your payment could not be completed.';
  const orderId = params.get('orderId');

  return (
    <div className="container" style={{ maxWidth: 640 }}>
      <div className="card" style={{ textAlign: 'center', marginTop: 36 }}>
        <div style={{ fontSize: 52 }}>⚠️</div>
        <h1 style={{ color: 'var(--red)', margin: '8px 0' }}>Payment Failed or Cancelled</h1>
        <div className="alert alert-error" style={{ textAlign: 'left' }}>{reason}</div>
        <p className="text-muted">
          No online order has been confirmed. You can try again or choose Cash on Delivery at checkout.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/checkout" className="btn">Try Again</Link>
          {orderId && <Link to={`/orders/${orderId}`} className="btn btn-secondary">View Order Status</Link>}
          <Link to="/cart" className="btn btn-outline">Back to Cart</Link>
        </div>
      </div>
    </div>
  );
}
