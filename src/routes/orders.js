import { Router } from 'express';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { ORDER_STATUSES } from '../models/constants.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { findOr404, isObjectId, pick } from '../utils/crud.js';

const router = Router();
const populate = [{ path: 'user', select: 'name email phone' }];

// Places an order without payment. Prices always come from the database.
router.post('/', requireAuth, async (req, res) => {
  const requested = Array.isArray(req.body.items) ? req.body.items : [];
  const lines = requested
    .filter((i) => isObjectId(i?.product))
    .map((i) => ({ product: i.product, qty: Math.max(1, Math.min(99, Math.floor(Number(i.qty) || 1))) }));
  if (!lines.length) throw new HttpError(400, 'Your basket is empty.');

  const products = await Product.find({ _id: { $in: lines.map((l) => l.product) }, active: true });
  const byId = new Map(products.map((p) => [p.id, p]));
  const missing = lines.filter((l) => !byId.has(String(l.product)));
  if (missing.length) throw new HttpError(409, 'Some items are no longer available. Remove them and try again.');

  const items = lines.map((l) => {
    const p = byId.get(String(l.product));
    return { product: p._id, title: p.title, price: p.price, qty: l.qty };
  });
  const total = Math.round(items.reduce((sum, i) => sum + i.price * i.qty, 0) * 100) / 100;

  const order = await Order.create({ user: req.user._id, items, total, note: pick(req.body, ['note']).note });
  res.status(201).json(order);
});

router.get('/mine', requireAuth, async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

router.get('/', requireAdmin, async (req, res) => {
  const filter = ORDER_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
  res.json(await Order.find(filter).populate(populate).sort({ createdAt: -1 }).limit(500));
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const order = await findOr404(Order, { _id: req.params.id });
  order.set(pick(req.body, ['status', 'paymentStatus', 'adminNote']));
  await order.save();
  res.json(await order.populate(populate));
});

export default router;
