import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, statusBadgeClass } from '../utils/format';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const emptyProduct = {
  name: '', description: '', category: '', sku: '', hsnCode: '', price: '', mrp: '',
  stock: '', image: '', compatibleModels: '', brand: 'Khodiyar / Universal', isFeatured: false, isActive: true,
};
const emptyCategory = { name: '', description: '', image: '', isActive: true };
const orderStatuses = ['Pending Payment', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const [productForm, setProductForm] = useState({ ...emptyProduct });
  const [editingProductId, setEditingProductId] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [categoryForm, setCategoryForm] = useState({ ...emptyCategory });
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, p, c, o, pay, u] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/products?all=true&limit=100'),
        api.get('/categories?all=true'),
        api.get('/admin/orders'),
        api.get('/admin/payments'),
        api.get('/admin/users'),
      ]);
      setStats(s.data);
      setProducts(p.data.products);
      setCategories(c.data);
      setOrders(o.data);
      setPayments(pay.data);
      setUsers(u.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) { navigate('/login?redirect=/admin'); return; }
    if (user.role !== 'admin') { setError('Admin access required.'); return; }
    loadAll();
  }, [user, navigate]);

  const notify = (message) => { setMsg(message); setError(''); setTimeout(() => setMsg(''), 4000); };
  const fail = (err) => { setError(getErrorMessage(err)); setMsg(''); };

  // ---- Product handlers ----
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProductForm((p) => ({ ...p, image: `${API_BASE.replace(/\/api$/, '')}${data.url}` }));
      notify('Image uploaded.');
    } catch (err) {
      fail(err);
    } finally {
      setUploading(false);
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...productForm };
      if (editingProductId) {
        await api.put(`/products/${editingProductId}`, payload);
        notify('Product updated.');
      } else {
        await api.post('/products', payload);
        notify('Product created.');
      }
      setProductForm({ ...emptyProduct });
      setEditingProductId(null);
      await loadAll();
    } catch (err) {
      fail(err);
    }
  };

  const editProduct = (p) => {
    setEditingProductId(p._id);
    setProductForm({
      name: p.name,
      description: p.description,
      category: p.category?._id || p.category,
      sku: p.sku,
      hsnCode: p.hsnCode,
      price: p.price,
      mrp: p.mrp || '',
      stock: p.stock,
      image: p.image,
      compatibleModels: (p.compatibleModels || []).join(', '),
      brand: p.brand || '',
      isFeatured: !!p.isFeatured,
      isActive: !!p.isActive,
    });
    setTab('products');
    window.scrollTo(0, 0);
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      notify('Product deleted.');
      await loadAll();
    } catch (err) { fail(err); }
  };

  // ---- Category handlers ----
  const saveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCategoryId) {
        await api.put(`/categories/${editingCategoryId}`, categoryForm);
        notify('Category updated.');
      } else {
        await api.post('/categories', categoryForm);
        notify('Category created.');
      }
      setCategoryForm({ ...emptyCategory });
      setEditingCategoryId(null);
      await loadAll();
    } catch (err) { fail(err); }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/categories/${id}`);
      notify('Category deleted.');
      await loadAll();
    } catch (err) { fail(err); }
  };

  // ---- Order status handler ----
  const editOrderField = (id, field, value) => {
    setOrders((prev) => prev.map((o) => (o._id === id ? { ...o, [field]: value } : o)));
  };

  const saveOrder = async (order) => {
    try {
      await api.put(`/admin/orders/${order._id}/status`, {
        orderStatus: order.orderStatus,
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
      });
      notify(`Order ${order.orderNumber} updated.`);
      await loadAll();
    } catch (err) { fail(err); }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Redirecting to login...'}</div>
        <Link to="/" className="btn">Home</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="section-subtitle">Manage products, categories, orders and payments</p>
      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="tabs">
        {['overview', 'products', 'categories', 'orders', 'payments', 'customers'].map((t) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {loading && <p className="text-muted">Loading dashboard...</p>}

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <>
          <div className="grid grid-4" style={{ marginBottom: 22 }}>
            <div className="stat-card"><div className="num">{stats.totalProducts ?? '-'}</div><div className="label">Total Products</div></div>
            <div className="stat-card"><div className="num">{stats.totalCustomers ?? '-'}</div><div className="label">Total Customers</div></div>
            <div className="stat-card"><div className="num">{stats.totalOrders ?? '-'}</div><div className="label">Total Orders</div></div>
            <div className="stat-card"><div className="num">₹{stats.totalSales ?? 0}</div><div className="label">Total Sales (Paid)</div></div>
          </div>
          <div className="grid grid-2">
            <div className="card">
              <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Recent Orders</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Order #</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    {(stats.recentOrders || []).map((o) => (
                      <tr key={o._id}>
                        <td><Link to={`/orders/${o._id}`}>{o.orderNumber}</Link></td>
                        <td>{o.user?.name || '-'}</td>
                        <td>₹{o.totalAmount}</td>
                        <td><span className={`badge ${statusBadgeClass(o.orderStatus)}`}>{o.orderStatus}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Low Stock Alert (≤ 5)</h3>
              {(stats.lowStock || []).length === 0 ? (
                <p className="text-muted">No low-stock products.</p>
              ) : (
                <ul className="spec-list">
                  {stats.lowStock.map((p) => (
                    <li key={p._id}><strong>{p.name}</strong><span>{p.stock} left ({p.sku})</span></li>
                  ))}
                </ul>
              )}
              <p className="text-muted" style={{ fontSize: 12 }}>Pending/Active orders: {stats.pendingOrders ?? 0}</p>
            </div>
          </div>
        </>
      )}

      {/* PRODUCTS */}
      {tab === 'products' && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>{editingProductId ? 'Edit Product' : 'Add New Product'}</h3>
            <form onSubmit={saveProduct}>
              <div className="form-group">
                <label>Product Name *</label>
                <input className="form-control" required value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category *</label>
                  <select className="form-control" required value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}>
                    <option value="">Select category</option>
                    {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Brand</label>
                  <input className="form-control" value={productForm.brand} onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>SKU *</label>
                  <input className="form-control" required value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>HSN Code *</label>
                  <input className="form-control" required value={productForm.hsnCode} onChange={(e) => setProductForm({ ...productForm, hsnCode: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Selling Price (₹) *</label>
                  <input type="number" min="0" className="form-control" required value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>MRP (₹)</label>
                  <input type="number" min="0" className="form-control" value={productForm.mrp} onChange={(e) => setProductForm({ ...productForm, mrp: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Stock Quantity *</label>
                <input type="number" min="0" className="form-control" required value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Compatible Models (comma separated)</label>
                <input className="form-control" placeholder="Hero Splendor, Honda Activa, Universal" value={productForm.compatibleModels} onChange={(e) => setProductForm({ ...productForm, compatibleModels: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description *</label>
                <textarea className="form-control" required value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Product Image URL *</label>
                <input className="form-control" required value={productForm.image} onChange={(e) => setProductForm({ ...productForm, image: e.target.value })} placeholder="https://... or upload below" />
              </div>
              <div className="form-group">
                <label>Or Upload Product Image (jpg, png, webp, max 2MB)</label>
                <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
                {uploading && <small className="text-muted"> Uploading...</small>}
                {productForm.image && <img src={productForm.image} alt="Preview" style={{ width: 90, height: 90, objectFit: 'cover', marginTop: 8, borderRadius: 6, border: '1px solid var(--border)' }} />}
              </div>
              <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
                <label><input type="checkbox" checked={productForm.isFeatured} onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })} /> Featured</label>
                <label><input type="checkbox" checked={productForm.isActive} onChange={(e) => setProductForm({ ...productForm, isActive: e.target.checked })} /> Active</label>
              </div>
              <button className="btn">{editingProductId ? 'Update Product' : 'Add Product'}</button>
              {editingProductId && (
                <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={() => { setEditingProductId(null); setProductForm({ ...emptyProduct }); }}>
                  Cancel Edit
                </button>
              )}
            </form>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>All Products ({products.length})</h3>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td><img src={p.image} alt="" style={{ width: 38, height: 38, objectFit: 'cover', borderRadius: 4, marginRight: 8, display: 'inline-block' }} />{p.name}<br /><small className="text-muted">{p.sku}</small></td>
                      <td>{p.categoryName}</td>
                      <td>₹{p.price}</td>
                      <td><span className={`badge ${p.stock > 0 ? 'badge-in' : 'badge-out'}`}>{p.stock}</span></td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button className="btn btn-sm btn-secondary" onClick={() => editProduct(p)}>Edit</button>{' '}
                        <button className="btn btn-sm btn-danger" onClick={() => deleteProduct(p._id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>{editingCategoryId ? 'Edit Category' : 'Add Category'}</h3>
            <form onSubmit={saveCategory}>
              <div className="form-group"><label>Name *</label><input className="form-control" required value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} /></div>
              <div className="form-group"><label>Description</label><textarea className="form-control" value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} /></div>
              <div className="form-group"><label>Image URL (optional)</label><input className="form-control" value={categoryForm.image} onChange={(e) => setCategoryForm({ ...categoryForm, image: e.target.value })} /></div>
              <label style={{ display: 'block', marginBottom: 14 }}><input type="checkbox" checked={categoryForm.isActive} onChange={(e) => setCategoryForm({ ...categoryForm, isActive: e.target.checked })} /> Active</label>
              <button className="btn">{editingCategoryId ? 'Update Category' : 'Add Category'}</button>
              {editingCategoryId && (
                <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={() => { setEditingCategoryId(null); setCategoryForm({ ...emptyCategory }); }}>Cancel</button>
              )}
            </form>
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Categories ({categories.length})</h3>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c._id}>
                      <td>{c.name}</td>
                      <td><span className={`badge ${c.isActive ? 'badge-in' : 'badge-out'}`}>{c.isActive ? 'Active' : 'Hidden'}</span></td>
                      <td>
                        <button className="btn btn-sm btn-secondary" onClick={() => { setEditingCategoryId(c._id); setCategoryForm({ name: c.name, description: c.description || '', image: c.image || '', isActive: c.isActive }); }}>Edit</button>{' '}
                        <button className="btn btn-sm btn-danger" onClick={() => deleteCategory(c._id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Customer Orders ({orders.length})</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order # / Date</th><th>Customer</th><th>Items</th><th>Total</th>
                  <th>Payment</th><th>Order Status</th><th>Courier</th><th>Tracking #</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td><strong>{o.orderNumber}</strong><br /><small className="text-muted">{formatDate(o.createdAt)}</small></td>
                    <td>{o.user?.name || '-'}<br /><small className="text-muted">{o.shippingAddress?.city}</small></td>
                    <td>{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</td>
                    <td>₹{o.totalAmount}<br /><small className="text-muted">{o.paymentMethod}</small></td>
                    <td><span className={`badge ${statusBadgeClass(o.paymentStatus)}`}>{o.paymentStatus}</span></td>
                    <td>
                      <select className="form-control" style={{ minWidth: 145 }} value={o.orderStatus} onChange={(e) => editOrderField(o._id, 'orderStatus', e.target.value)}>
                        {orderStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td><input className="form-control" style={{ minWidth: 110 }} value={o.courierName || ''} placeholder="e.g. Delhivery" onChange={(e) => editOrderField(o._id, 'courierName', e.target.value)} /></td>
                    <td><input className="form-control" style={{ minWidth: 130 }} value={o.trackingNumber || ''} placeholder="Tracking no." onChange={(e) => editOrderField(o._id, 'trackingNumber', e.target.value)} /></td>
                    <td>
                      <button className="btn btn-sm" onClick={() => saveOrder(o)}>Save</button><br />
                      <Link to={`/orders/${o._id}`} style={{ fontSize: 12, display: 'inline-block', marginTop: 5 }}>Details</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-muted" style={{ fontSize: 12 }}>
            Courier tracking is managed manually. Select <strong>Shipped</strong> and save after entering courier name and tracking number.
          </p>
        </div>
      )}

      {/* PAYMENTS */}
      {tab === 'payments' && (
        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Payment Details ({payments.length})</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th><th>Razorpay Order ID</th><th>Payment ID / Reason</th></tr></thead>
              <tbody>
                {payments.length === 0 && <tr><td colSpan={7} className="text-muted">No Razorpay payment records yet.</td></tr>}
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td>{formatDate(p.createdAt)}</td>
                    <td>{p.order?.orderNumber || '-'}</td>
                    <td>{p.user?.name || '-'}</td>
                    <td>₹{p.amount}</td>
                    <td><span className={`badge ${p.status === 'captured' ? 'badge-paid' : p.status === 'failed' ? 'badge-failed' : 'badge-pending'}`}>{p.status}</span></td>
                    <td style={{ fontSize: 12 }}>{p.razorpayOrderId || '-'}</td>
                    <td style={{ fontSize: 12 }}>{p.razorpayPaymentId || p.failureReason || '-'}<br />{p.method && <small className="text-muted">Method: {p.method}</small>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CUSTOMERS */}
      {tab === 'customers' && (
        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>Registered Users ({users.length})</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Saved Addresses</th><th>Joined</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.phone}</td>
                    <td><span className={`badge ${u.role === 'admin' ? 'badge-info' : 'badge-paid'}`}>{u.role}</span></td>
                    <td>{(u.addresses || []).length}</td>
                    <td>{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
