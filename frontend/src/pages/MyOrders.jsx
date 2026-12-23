import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, statusBadgeClass } from '../utils/format';

export default function MyOrders() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { navigate('/login?redirect=/orders'); return; }
    api.get('/orders/my')
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="container">
      <h1 className="page-title">My Orders</h1>
      <p className="section-subtitle">View your order history, payment status and shipment tracking</p>
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="text-muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="empty-state card">
          <h2>No orders yet</h2>
          <p>When you place an order, it will appear here.</p>
          <Link to="/products" className="btn">Start Shopping</Link>
        </div>
      ) : (
        <div className="table-wrap card">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Date</th>
                <th>Products</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Order Status</th>
                <th>Tracking</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td><strong>{o.orderNumber}</strong></td>
                  <td>{formatDate(o.createdAt)}</td>
                  <td>{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</td>
                  <td><strong>₹{o.totalAmount}</strong></td>
                  <td><span className={`badge ${statusBadgeClass(o.paymentStatus)}`}>{o.paymentStatus}</span><br /><small className="text-muted">{o.paymentMethod}</small></td>
                  <td><span className={`badge ${statusBadgeClass(o.orderStatus)}`}>{o.orderStatus}</span></td>
                  <td>{o.trackingNumber ? `${o.courierName || 'Courier'}: ${o.trackingNumber}` : 'Not shipped yet'}</td>
                  <td><Link to={`/orders/${o._id}`} className="btn btn-sm">View Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
