import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { formatDate, statusBadgeClass } from '../utils/format';

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    api.get(`/orders/${id}`)
      .then(({ data }) => setOrder(data))
      .catch((err) => setError(getErrorMessage(err)));
  };

  useEffect(() => { load(); }, [id]);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    setError('');
    try {
      const { data } = await api.put(`/orders/${id}/cancel`, { reason: 'Requested by customer' });
      setOrder((prev) => ({ ...prev, ...data.order }));
      setMsg('Order cancelled successfully. Refund (if paid online) will be processed as per store policy.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  // Download a simple printable HTML invoice from order data
  const downloadInvoice = () => {
    if (!order) return;
    const addr = order.shippingAddress;
    const rows = order.items.map(
      (i) => `<tr><td>${i.name}</td><td>${i.sku || '-'}</td><td>${i.hsnCode || '-'}</td><td>${i.qty}</td><td>₹${i.price}</td><td>₹${i.price * i.qty}</td></tr>`
    ).join('');
    const html = `<!doctype html><html><head><title>Invoice ${order.orderNumber}</title>
      <style>body{font-family:Arial,sans-serif;padding:30px;color:#1f2a37}table{width:100%;border-collapse:collapse;margin:20px 0}
      th,td{border:1px solid #ccc;padding:8px;text-align:left}th{background:#f2f4f7}h1{color:#123456}</style></head><body>
      <h1>Khodiyar Auto Parts - Invoice</h1>
      <p><strong>Order Number:</strong> ${order.orderNumber}<br/>
      <strong>Date:</strong> ${formatDate(order.createdAt)}<br/>
      <strong>Payment Method:</strong> ${order.paymentMethod}<br/>
      <strong>Payment Status:</strong> ${order.paymentStatus}${order.payment?.razorpayPaymentId ? ` (Txn: ${order.payment.razorpayPaymentId})` : ''}<br/>
      <strong>Order Status:</strong> ${order.orderStatus}</p>
      <p><strong>Ship To:</strong><br/>${addr.fullName}, ${addr.line1}${addr.line2 ? ', ' + addr.line2 : ''}, ${addr.city}, ${addr.state} - ${addr.pincode}, Phone: ${addr.phone}</p>
      <table><thead><tr><th>Product</th><th>SKU</th><th>HSN</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>
      <p style="text-align:right">
      Subtotal: ₹${order.subtotal}<br/>Shipping: ₹${order.shippingCharge}<br/>GST: ₹${order.tax}<br/>
      <strong>Total: ₹${order.totalAmount}</strong></p>
      <p style="font-size:12px;color:#666">Sample invoice for demo store. Contact details are placeholders.</p>
      <script>window.onload=function(){window.print()}<\/script></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invoice-${order.orderNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (error) return <div className="container"><div className="alert alert-error">{error}</div><Link to="/orders" className="btn">Back to Orders</Link></div>;
  if (!order) return <div className="container"><p className="text-muted">Loading order...</p></div>;

  const canCancel = !['Shipped', 'Delivered', 'Cancelled'].includes(order.orderStatus);
  const addr = order.shippingAddress;

  return (
    <div className="container">
      <p><Link to="/orders">← Back to My Orders</Link></p>
      <h1 className="page-title">Order {order.orderNumber}</h1>
      <p className="section-subtitle">Placed on {formatDate(order.createdAt)}</p>
      {msg && <div className="alert alert-success">{msg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Purchased Products</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Product</th><th>SKU</th><th>HSN</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
              <tbody>
                {order.items.map((item, idx) => (
                  <tr key={idx}>
                    <td><img src={item.image} alt={item.name} style={{ width: 42, height: 42, objectFit: 'cover', borderRadius: 4, display: 'inline-block', marginRight: 8 }} />{item.name}</td>
                    <td>{item.sku || '-'}</td>
                    <td>{item.hsnCode || '-'}</td>
                    <td>{item.qty}</td>
                    <td>₹{item.price}</td>
                    <td>₹{item.price * item.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ maxWidth: 300, marginLeft: 'auto', marginTop: 14 }}>
            <div className="summary-row"><span>Subtotal</span><span>₹{order.subtotal}</span></div>
            <div className="summary-row"><span>Shipping</span><span>₹{order.shippingCharge}</span></div>
            <div className="summary-row"><span>GST</span><span>₹{order.tax}</span></div>
            <div className="summary-row total"><span>Total</span><span>₹{order.totalAmount}</span></div>
          </div>
        </div>

        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Status &amp; Shipment</h3>
            <ul className="spec-list">
              <li><strong>Order Status</strong><span><span className={`badge ${statusBadgeClass(order.orderStatus)}`}>{order.orderStatus}</span></span></li>
              <li><strong>Payment Status</strong><span><span className={`badge ${statusBadgeClass(order.paymentStatus)}`}>{order.paymentStatus}</span> ({order.paymentMethod})</span></li>
              {order.payment?.razorpayPaymentId && <li><strong>Transaction ID</strong><span>{order.payment.razorpayPaymentId}</span></li>}
              <li><strong>Courier Company</strong><span>{order.courierName || 'Not assigned yet'}</span></li>
              <li><strong>Tracking Number</strong><span>{order.trackingNumber || 'Not shipped yet'}</span></li>
              {order.deliveredAt && <li><strong>Delivered On</strong><span>{formatDate(order.deliveredAt)}</span></li>}
              {order.cancelReason && <li><strong>Cancel Reason</strong><span>{order.cancelReason}</span></li>}
            </ul>
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Delivery Address</h3>
            <p style={{ margin: 0 }}>
              {addr.fullName}<br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
              {addr.city}, {addr.state} - {addr.pincode}<br />Mobile: {addr.phone}
              {addr.email && <><br />Email: {addr.email}</>}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn" onClick={downloadInvoice}>Download Invoice</button>
            {canCancel && (
              <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>
                {cancelling ? 'Cancelling...' : 'Request Cancellation'}
              </button>
            )}
          </div>
          <p className="text-muted" style={{ fontSize: 12 }}>
            Orders can be cancelled before they are shipped. Paid online orders are marked for refund after approval.
          </p>
        </div>
      </div>
    </div>
  );
}
