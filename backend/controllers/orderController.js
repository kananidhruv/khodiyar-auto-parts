import Razorpay from 'razorpay';
import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Payment from '../models/Payment.js';
import { calcTotals, round2 } from '../utils/pricing.js';

const getRazorpay = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret || key_id.includes('your_key_id')) {
    return null;
  }
  return new Razorpay({ key_id, key_secret });
};

// Build order items from DB (never trust client prices)
const buildOrderItems = async (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Cart is empty');
  }
  const detailed = [];
  for (const it of items) {
    const product = await Product.findById(it.product);
    if (!product || !product.isActive) {
      throw new Error(`Product not available: ${it.product}`);
    }
    const qty = Number(it.qty);
    if (!qty || qty < 1) throw new Error('Invalid quantity');
    if (product.stock < qty) {
      throw new Error(`Insufficient stock for ${product.name}. Available: ${product.stock}`);
    }
    detailed.push({
      product: product._id,
      name: product.name,
      image: product.image,
      price: product.price,
      qty,
      sku: product.sku,
      hsnCode: product.hsnCode,
    });
  }
  return detailed;
};

const decrementStock = async (items) => {
  for (const item of items) {
    const res = await Product.updateOne(
      { _id: item.product, stock: { $gte: item.qty } },
      { $inc: { stock: -item.qty } }
    );
    if (res.modifiedCount === 0) {
      throw new Error(`Stock update failed for ${item.name}. Please try again.`);
    }
  }
};

const restoreStock = async (items) => {
  for (const item of items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.qty } });
  }
};

// POST /api/orders - create order (COD or initiate Razorpay)
export const createOrder = async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod } = req.body;
    if (!shippingAddress) return res.status(400).json({ message: 'Shipping address is required' });
    const required = ['fullName', 'phone', 'line1', 'city', 'state', 'pincode'];
    for (const f of required) {
      if (!shippingAddress[f]) return res.status(400).json({ message: `Missing address field: ${f}` });
    }
    if (!['Razorpay', 'COD'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Invalid payment method' });
    }
    if (paymentMethod === 'COD' && process.env.COD_ENABLED !== 'true') {
      return res.status(400).json({ message: 'Cash on Delivery is not available' });
    }

    const orderItems = await buildOrderItems(items);
    const itemsSubtotal = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    const totals = calcTotals(itemsSubtotal);

    // For COD, confirm immediately and decrement stock
    if (paymentMethod === 'COD') {
      // Decrement stock atomically per item
      await decrementStock(orderItems);
      const order = await Order.create({
        user: req.user._id,
        items: orderItems,
        shippingAddress,
        paymentMethod: 'COD',
        paymentStatus: 'Pending',
        orderStatus: 'Confirmed',
        subtotal: totals.subtotal,
        shippingCharge: totals.shipping,
        tax: totals.tax,
        totalAmount: totals.total,
      });
      return res.status(201).json({ order, paymentMethod: 'COD' });
    }

    // Razorpay: create a pending order, create razorpay order, store payment record
    const razorpay = getRazorpay();
    if (!razorpay) {
      return res.status(400).json({
        message: 'Online payment is not configured. Please set Razorpay test keys in backend/.env or use Cash on Delivery.',
      });
    }

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod: 'Razorpay',
      paymentStatus: 'Pending',
      orderStatus: 'Pending Payment',
      subtotal: totals.subtotal,
      shippingCharge: totals.shipping,
      tax: totals.tax,
      totalAmount: totals.total,
    });

    // Amount in paise
    const amountPaise = Math.round(totals.total * 100);
    // Razorpay receipt must be <= 40 chars
    const receipt = `kap_${order._id.toString().slice(-10)}_${Date.now().toString().slice(-8)}`.slice(0, 40);

    const rpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        userId: req.user._id.toString(),
      },
    });

    await Payment.create({
      order: order._id,
      user: req.user._id,
      provider: 'Razorpay',
      amount: totals.total,
      currency: 'INR',
      status: 'created',
      razorpayOrderId: rpOrder.id,
      notes: { receipt },
    });

    return res.status(201).json({
      order,
      paymentMethod: 'Razorpay',
      razorpay: {
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: rpOrder.id,
        amount: rpOrder.amount,
        currency: rpOrder.currency,
        name: process.env.STORE_NAME || 'Khodiyar Auto Parts',
        description: `Order ${order.orderNumber}`,
        prefill: {
          name: shippingAddress.fullName,
          email: shippingAddress.email || req.user.email,
          contact: shippingAddress.phone,
        },
      },
    });
  } catch (error) {
    console.error('createOrder error:', error);
    return res.status(500).json({ message: error.message || 'Failed to create order' });
  }
};

// POST /api/orders/verify-payment
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !orderId) {
      return res.status(400).json({ message: 'Missing payment verification fields' });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    // Ensure the order belongs to the user
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Idempotency: if already paid, return success
    if (order.isPaid && order.paymentStatus === 'Paid') {
      return res.json({ message: 'Payment already verified', order });
    }

    const payment = await Payment.findOne({ order: order._id, razorpayOrderId: razorpay_order_id });
    if (!payment) return res.status(404).json({ message: 'Payment record not found' });

    // Prevent duplicate/ conflicting payment IDs
    if (payment.razorpayPaymentId && payment.razorpayPaymentId !== razorpay_payment_id) {
      return res.status(400).json({ message: 'Payment mismatch detected' });
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== razorpay_signature) {
      payment.status = 'failed';
      payment.failureReason = 'Signature verification failed';
      await payment.save();
      order.paymentStatus = 'Failed';
      await order.save();
      return res.status(400).json({ message: 'Payment verification failed. Invalid signature.' });
    }

    // Signature valid: mark paid, decrement stock, confirm order
    // Decrement stock only once (when moving to paid)
    await decrementStock(order.items);

    payment.status = 'captured';
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    await payment.save();

    order.isPaid = true;
    order.paidAt = new Date();
    order.paymentStatus = 'Paid';
    order.orderStatus = 'Confirmed';
    await order.save();

    return res.json({ message: 'Payment verified successfully', order });
  } catch (error) {
    console.error('verifyPayment error:', error);
    return res.status(500).json({ message: error.message || 'Payment verification failed' });
  }
};

// POST /api/orders/payment-failed - mark failure (client-reported)
export const paymentFailed = async (req, res) => {
  try {
    const { orderId, reason, razorpay_order_id } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (order.isPaid) return res.json({ message: 'Order already paid', order });

    order.paymentStatus = 'Failed';
    order.orderStatus = 'Pending Payment';
    await order.save();

    const payment = await Payment.findOne({ order: order._id, ...(razorpay_order_id ? { razorpayOrderId: razorpay_order_id } : {}) });
    if (payment) {
      payment.status = 'failed';
      payment.failureReason = reason || 'Payment failed';
      await payment.save();
    }
    res.json({ message: 'Payment marked as failed', order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/orders/webhook/razorpay - webhook (raw body)
export const razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret || secret === 'your_webhook_secret') {
      // Accept but don't process if not configured
      return res.status(200).json({ status: 'webhook not configured' });
    }

    const signature = req.headers['x-razorpay-signature'];
    const body = req.body; // raw buffer
    const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
    if (expected !== signature) {
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    const event = JSON.parse(body.toString());
    const eventType = event.event;

    if (eventType === 'payment.captured') {
      const entity = event.payload.payment.entity;
      const rpOrderId = entity.order_id;
      const rpPaymentId = entity.id;
      const payment = await Payment.findOne({ razorpayOrderId: rpOrderId });
      if (payment && payment.status !== 'captured') {
        const order = await Order.findById(payment.order);
        if (order && !order.isPaid) {
          // Verify amount matches
          const expectedPaise = Math.round(order.totalAmount * 100);
          if (Number(entity.amount) === expectedPaise) {
            await decrementStock(order.items);
            payment.status = 'captured';
            payment.razorpayPaymentId = rpPaymentId;
            payment.method = entity.method || '';
            await payment.save();
            order.isPaid = true;
            order.paidAt = new Date();
            order.paymentStatus = 'Paid';
            order.orderStatus = 'Confirmed';
            await order.save();
          }
        }
      }
    }

    if (eventType === 'payment.failed') {
      const entity = event.payload.payment.entity;
      const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
      if (payment && payment.status !== 'captured') {
        payment.status = 'failed';
        payment.failureReason = entity.error_description || 'Payment failed';
        payment.razorpayPaymentId = entity.id;
        await payment.save();
        const order = await Order.findById(payment.order);
        if (order && !order.isPaid) {
          order.paymentStatus = 'Failed';
          await order.save();
        }
      }
    }

    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Webhook error:', error);
    // Return 200 to avoid Razorpay retries for processing bugs; log instead
    return res.status(200).json({ status: 'error logged' });
  }
};

// GET /api/orders/my
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/orders/:id
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    // Allow owner or admin
    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }
    const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 });
    res.json({ ...order.toObject(), payment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/orders/:id/cancel (customer)
export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (['Shipped', 'Delivered'].includes(order.orderStatus)) {
      return res.status(400).json({ message: 'Order cannot be cancelled after shipping' });
    }
    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({ message: 'Order is already cancelled' });
    }

    // Restore stock only if it was decremented (COD confirmed or paid online)
    const stockWasDecremented = order.paymentMethod === 'COD' || order.isPaid;
    if (stockWasDecremented) {
      await restoreStock(order.items);
    }

    order.orderStatus = 'Cancelled';
    order.cancelledAt = new Date();
    order.cancelReason = req.body.reason || 'Cancelled by customer';
    // If paid online, mark for refund handling (manual)
    if (order.isPaid) {
      order.paymentStatus = 'Refunded';
    }
    await order.save();
    res.json({ message: 'Order cancelled', order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
