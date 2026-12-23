import express from 'express';
import { getStats, getAllOrders, updateOrderStatus, getPayments, getUsers } from '../controllers/adminController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', getStats);
router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);
router.get('/payments', getPayments);
router.get('/users', getUsers);

export default router;
