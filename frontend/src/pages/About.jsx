import { Link } from 'react-router-dom';

export default function About() {
  return (
    <div className="container">
      <h1 className="page-title">About Us</h1>
      <div className="card policy-page" style={{ maxWidth: 860 }}>
        <h2>Khodiyar Auto Parts</h2>
        <p>
          Khodiyar Auto Parts is a simple online store for two-wheeler spare parts and accessories in India.
          We aim to make it easy for bike and scooter owners to find parts by category, compatible vehicle model,
          SKU or name, and place orders online with secure payment or Cash on Delivery.
        </p>

        <h2>What We Offer</h2>
        <ul>
          <li>Rubber parts, brake parts, clutch parts, cable parts, engine parts and electrical spares</li>
          <li>Bike and scooter accessories such as handle grips, mirrors, mobile holders and foot mats</li>
          <li>Every listing shows SKU, HSN code, price, stock and compatible vehicle models</li>
          <li>Online payment through Razorpay (UPI, cards, net banking) and Cash on Delivery</li>
          <li>Order tracking, cancellations before dispatch, and downloadable invoices</li>
        </ul>

        <h2>Important Note About This Demo</h2>
        <div className="alert alert-info">
          All 20 products, prices, images, stock quantities, contact details and business policies in this website
          are <strong>editable sample placeholders</strong>. They do not represent actual store inventory or a live business.
          Replace them with your real catalog, pricing, GST details and policies before going live.
        </div>

        <h2>Get in Touch</h2>
        <p>
          Reach us on WhatsApp, phone or email using the details on our <Link to="/contact">Contact Us</Link> page.
        </p>
        <Link to="/products" className="btn">Explore Products</Link>
      </div>
    </div>
  );
}
