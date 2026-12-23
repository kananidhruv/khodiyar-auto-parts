// Local integration test for Razorpay signature verification + idempotency.
// Creates a fake unpaid order + payment record and calls the real verifyPayment controller logic over HTTP.
import dotenv from 'dotenv';
import crypto from 'crypto';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import generateToken from '../utils/generateToken.js';

dotenv.config();

const run = async () => {
  await connectDB();
  const BASE = `http://localhost:${process.env.PORT || 5000}/api`;
  const user = await User.findOne({ email: 'customer@khodiyar.com' });
  const product = await Product.findOne({ sku: 'KAP-ACC-001' });
  const stockBefore = product.stock;
  const token = generateToken(user._id);

  const subtotal = product.price * 2;
  const shipping = 60;
  const tax = Math.round(subtotal * 0.18 * 100) / 100;
  const total = subtotal + shipping + tax;

  const order = await Order.create({
    user: user._id,
    items: [{ product: product._id, name: product.name, image: product.image, price: product.price, qty: 2, sku: product.sku, hsnCode: product.hsnCode }],
    shippingAddress: { fullName: 'Test', phone: '9123456780', line1: '1 Test Rd', city: 'Rajkot', state: 'Gujarat', pincode: '360001' },
    paymentMethod: 'Razorpay',
    paymentStatus: 'Pending',
    orderStatus: 'Pending Payment',
    subtotal, shippingCharge: shipping, tax, totalAmount: total,
  });

  const rpOrderId = `order_test_${Date.now()}`;
  await Payment.create({ order: order._id, user: user._id, amount: total, status: 'created', razorpayOrderId: rpOrderId });

  // 1. Invalid signature must fail
  let res = await fetch(`${BASE}/orders/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ orderId: order._id.toString(), razorpay_order_id: rpOrderId, razorpay_payment_id: 'pay_test_1', razorpay_signature: 'bad_signature' }),
  });
  console.log('Invalid signature -> HTTP', res.status, await res.text());
  if (res.status !== 400) throw new Error('Expected 400 for invalid signature');

  // 2. Valid signature must confirm order, mark paid, decrement stock
  const rpPaymentId = 'pay_test_123';
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${rpOrderId}|${rpPaymentId}`).digest('hex');
  res = await fetch(`${BASE}/orders/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ orderId: order._id.toString(), razorpay_order_id: rpOrderId, razorpay_payment_id: rpPaymentId, razorpay_signature: expected }),
  });
  const ok = await res.json();
  console.log('Valid signature -> HTTP', res.status, ok.order?.orderStatus, ok.order?.paymentStatus);
  if (res.status !== 200 || ok.order.orderStatus !== 'Confirmed' || !ok.order.isPaid) {
    throw new Error('Payment verification failed');
  }

  // 3. Stock decremented exactly once
  const productAfter = await Product.findById(product._id);
  console.log('Stock:', stockBefore, '->', productAfter.stock);
  if (productAfter.stock !== stockBefore - 2) throw new Error('Stock not decremented correctly');

  // 4. Duplicate verification attempt must be idempotent (no extra stock decrement)
  res = await fetch(`${BASE}/orders/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ orderId: order._id.toString(), razorpay_order_id: rpOrderId, razorpay_payment_id: rpPaymentId, razorpay_signature: expected }),
  });
  const dup = await res.json();
  const productAfterDup = await Product.findById(product._id);
  console.log('Duplicate verification -> HTTP', res.status, dup.message, 'stock:', productAfterDup.stock);
  if (productAfterDup.stock !== stockBefore - 2) throw new Error('Duplicate verification changed stock');

  // Cleanup test artifacts
  await Order.deleteOne({ _id: order._id });
  await Payment.deleteMany({ order: order._id });
  await Product.updateOne({ _id: product._id }, { $set: { stock: stockBefore } });
  console.log('Payment verification flow PASSED');
  await mongoose.disconnect();
};

run().catch((e) => { console.error(e); process.exit(1); });
