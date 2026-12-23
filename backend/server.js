import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';

import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { razorpayWebhook } from './controllers/orderController.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);

app.use(morgan('dev'));

// Razorpay webhook needs the raw body for signature verification.
// Mount this BEFORE express.json().
app.post('/api/orders/webhook/razorpay', express.raw({ type: 'application/json' }), razorpayWebhook);

// JSON body parser for the rest of the app
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', store: process.env.STORE_NAME || 'Khodiyar Auto Parts' });
});

// Public config for frontend (no secrets)
app.get('/api/config/public', (req, res) => {
  res.json({
    storeName: process.env.STORE_NAME || 'Khodiyar Auto Parts',
    storeEmail: process.env.STORE_EMAIL || '',
    storePhone: process.env.STORE_PHONE || '',
    storeWhatsapp: process.env.STORE_WHATSAPP || '',
    storeAddress: process.env.STORE_ADDRESS || '',
    codEnabled: process.env.COD_ENABLED === 'true',
    shippingFlatRate: Number(process.env.SHIPPING_FLAT_RATE || 60),
    freeShippingAbove: Number(process.env.FREE_SHIPPING_ABOVE || 999),
    gstRate: Number(process.env.GST_RATE || 0.18),
    razorpayKeyId: process.env.RAZORPAY_KEY_ID && !process.env.RAZORPAY_KEY_ID.includes('your_key_id')
      ? process.env.RAZORPAY_KEY_ID
      : '',
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);

// Error handlers
app.use(notFound);
app.use(errorHandler);

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
