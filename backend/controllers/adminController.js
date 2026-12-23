import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';

// GET /api/admin/stats
export const getStats = async (req, res) => {
  try {
    const [totalProducts, totalCustomers, totalOrders, salesAgg, recentOrders, lowStock] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { paymentStatus: 'Paid', orderStatus: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(8).populate('user', 'name email'),
      Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(10).select('name stock sku'),
    ]);

    const totalSales = salesAgg.length > 0 ? salesAgg[0].total : 0;
    const pendingOrders = await Order.countDocuments({ orderStatus: { $in: ['Pending Payment', 'Confirmed', 'Packed'] } });

    res.json({
      totalProducts,
      totalCustomers,
      totalOrders,
      totalSales,
      pendingOrders,
      recentOrders,
      lowStock,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/orders
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/admin/orders/:id/status
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus, courierName, trackingNumber, notes } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const allowed = ['Pending Payment', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
    if (orderStatus && !allowed.includes(orderStatus)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    // If cancelling from admin, restore stock if it was decremented
    if (orderStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
      const stockWasDecremented = order.paymentMethod === 'COD' || order.isPaid;
      if (stockWasDecremented) {
        for (const item of order.items) {
          await Product.updateOne({ _id: item.product }, { $inc: { stock: item.qty } });
        }
      }
      order.cancelledAt = new Date();
      order.cancelReason = req.body.cancelReason || 'Cancelled by admin';
      if (order.isPaid) order.paymentStatus = 'Refunded';
    }

    if (orderStatus) order.orderStatus = orderStatus;
    if (courierName !== undefined) order.courierName = courierName;
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
    if (notes !== undefined) order.notes = notes;

    if (orderStatus === 'Delivered') {
      order.deliveredAt = new Date();
      if (order.paymentMethod === 'COD') {
        order.isPaid = true;
        order.paidAt = order.paidAt || new Date();
        order.paymentStatus = 'Paid';
      }
    }

    const updated = await order.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/payments
export const getPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'name email')
      .populate('order', 'orderNumber totalAmount orderStatus')
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/users
export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
