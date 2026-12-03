import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Enquiry } from '../models/Enquiry.js';
import { ENQUIRY_STATUSES, ENQUIRY_TYPES } from '../models/constants.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { findOr404, isObjectId, pick } from '../utils/crud.js';

const router = Router();
const populate = [
  { path: 'user', select: 'name email interest' },
  { path: 'product', select: 'title slug' },
  { path: 'service', select: 'title slug' },
];

const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'You have sent a lot of requests. Try again in an hour.' },
});

// Anyone can send an enquiry; signed-in users get it linked to their account.
router.post('/', submitLimiter, async (req, res) => {
  const data = pick(req.body, ['type', 'name', 'email', 'phone', 'subject', 'message', 'budget']);
  if (req.user) {
    data.user = req.user._id;
    data.name ||= req.user.name;
    data.email ||= req.user.email;
  }
  if (isObjectId(req.body.product)) data.product = req.body.product;
  if (isObjectId(req.body.service)) data.service = req.body.service;
  if (Array.isArray(req.body.referenceImages)) {
    data.referenceImages = req.body.referenceImages
      .filter((u) => typeof u === 'string' && u.startsWith('/uploads/'))
      .slice(0, 6);
  }
  const enquiry = await Enquiry.create(data);
  res.status(201).json(enquiry);
});

router.get('/mine', requireAuth, async (req, res) => {
  res.json(await Enquiry.find({ user: req.user._id }).populate(populate).sort({ createdAt: -1 }));
});

router.get('/', requireAdmin, async (req, res) => {
  const filter = {};
  if (ENQUIRY_TYPES.includes(req.query.type)) filter.type = req.query.type;
  if (ENQUIRY_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  res.json(await Enquiry.find(filter).populate(populate).sort({ createdAt: -1 }).limit(500));
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const enquiry = await findOr404(Enquiry, { _id: req.params.id });
  enquiry.set(pick(req.body, ['status', 'adminNote']));
  await enquiry.save();
  res.json(await enquiry.populate(populate));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const enquiry = await findOr404(Enquiry, { _id: req.params.id });
  await enquiry.deleteOne();
  res.status(204).end();
});

export default router;
