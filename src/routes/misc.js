import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { uploadImages } from '../middleware/upload.js';
import { findOr404, pick } from '../utils/crud.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Enquiry } from '../models/Enquiry.js';
import { MeetingRequest } from '../models/MeetingRequest.js';
import { Post } from '../models/Post.js';
import { Project } from '../models/Project.js';
import { Design } from '../models/Design.js';
import { Settings } from '../models/Settings.js';
import { youtubeIntegration } from '../integrations/youtube.js';

// ---- Uploads ---------------------------------------------------------------
export const uploadsRouter = Router();

uploadsRouter.post('/', requireAuth, uploadImages, (req, res) => {
  if (!req.files?.length) throw new HttpError(400, 'Choose at least one image to upload.');
  res.status(201).json({ urls: req.files.map((f) => `/uploads/${f.filename}`) });
});

// ---- Users (admin) ---------------------------------------------------------
export const usersRouter = Router();

usersRouter.get('/', requireAdmin, async (_req, res) => {
  res.json(await User.find().sort({ createdAt: -1 }).limit(1000));
});

usersRouter.post('/', requireAdmin, async (req, res) => {
  const data = pick(req.body, ['name', 'email', 'password', 'interest', 'phone', 'role']);
  if (!data.name || !data.email || !data.password) {
    throw new HttpError(400, 'Name, email and password are required.');
  }
  if (String(data.password).length < 8) {
    throw new HttpError(400, 'Use a password with at least 8 characters.');
  }
  if (data.role && !['user', 'admin'].includes(data.role)) {
    throw new HttpError(400, 'Role must be user or admin.');
  }
  const existing = await User.findOne({ email: String(data.email).toLowerCase().trim() });
  if (existing) throw new HttpError(409, 'That email already has an account.');
  const user = await User.create({ ...data, role: data.role || 'user' });
  res.status(201).json(user);
});

usersRouter.patch('/:id', requireAdmin, async (req, res) => {
  const user = await findOr404(User, { _id: req.params.id });
  const data = pick(req.body, ['role', 'interest']);
  if (data.role && user.id === req.user.id && data.role !== 'admin') {
    throw new HttpError(400, "You can't remove your own admin access.");
  }
  user.set(data);
  await user.save();
  res.json(user);
});

// ---- Admin overview --------------------------------------------------------
export const adminRouter = Router();

adminRouter.get('/stats', requireAdmin, async (_req, res) => {
  const [users, byInterest, products, ordersAwaiting, newEnquiries, enquiriesByType, meetingsRequested, posts, projects, designs] =
    await Promise.all([
      User.countDocuments(),
      User.aggregate([{ $group: { _id: '$interest', count: { $sum: 1 } } }]),
      Product.countDocuments({ active: true }),
      Order.countDocuments({ status: 'awaiting-payment' }),
      Enquiry.countDocuments({ status: 'new' }),
      Enquiry.aggregate([{ $match: { status: 'new' } }, { $group: { _id: '$type', count: { $sum: 1 } } }]),
      MeetingRequest.countDocuments({ status: 'requested' }),
      Post.countDocuments({ published: true }),
      Project.countDocuments({ published: true }),
      Design.countDocuments({ published: true }),
    ]);
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
  res.json({
    users,
    usersByInterest: toMap(byInterest),
    products,
    ordersAwaiting,
    newEnquiries,
    newEnquiriesByType: toMap(enquiriesByType),
    meetingsRequested,
    posts,
    projects,
    designs,
  });
});

// ---- YouTube (planned) -----------------------------------------------------
export const youtubeRouter = Router();

youtubeRouter.get('/videos', async (_req, res) => {
  const { youtube } = await Settings.get();
  const live = youtube.feedEnabled && youtubeIntegration.ready;
  const videos = live ? await youtubeIntegration.getLatestVideos({ channelId: youtube.channelId }) : [];
  res.json({ live, channelUrl: youtube.channelUrl, videos });
});
