export default function ShippingPolicy() {
  return (
    <div className="container">
      <h1 className="page-title">Shipping Policy</h1>
      <div className="card policy-page" style={{ maxWidth: 860 }}>
        <div className="alert alert-info">Editable placeholder policy. Update rates, timelines and courier details for your store.</div>
        <h2>1. Shipping Charges</h2>
        <p>A flat shipping charge of ₹60 applies to orders below ₹999. Orders of ₹999 or more are shipped free. Final shipping is calculated on the server at checkout.</p>
        <h2>2. Delivery Timeline</h2>
        <p>Orders are usually dispatched within 1–2 business days after confirmation. Estimated delivery across India is 3–7 business days depending on location (placeholder).</p>
        <h2>3. Courier and Tracking</h2>
        <p>We currently use manual courier tracking. Once dispatched, the courier company name and tracking number are added to your order in the admin panel and shown under My Orders.</p>
        <h2>4. Cash on Delivery</h2>
        <p>COD is available as a separate payment option where enabled. Please keep the exact payable amount ready at the time of delivery.</p>
      </div>
    </div>
  );
}
