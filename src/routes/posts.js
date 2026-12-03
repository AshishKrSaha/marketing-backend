import { Router } from 'express';
import { Post } from '../models/Post.js';
import { POST_SECTIONS } from '../models/constants.js';
import { adminCrud, findOr404, idOrSlug } from '../utils/crud.js';

const router = Router();

router.get('/', async (req, res) => {
  const filter = { published: true };
  if (POST_SECTIONS.includes(req.query.section)) filter.section = req.query.section;
  const limit = Math.min(Number(req.query.limit) || 30, 100);
  res.json(await Post.find(filter).select('-body').sort({ publishedAt: -1 }).limit(limit));
});

adminCrud(router, Post, {
  fields: ['title', 'excerpt', 'body', 'coverImage', 'images', 'section', 'published'],
  slugFrom: 'title',
});

router.get('/:slug', async (req, res) => {
  const filter = { ...idOrSlug(req.params.slug), ...(req.user?.role !== 'admin' && { published: true }) };
  res.json(await findOr404(Post, filter, 'This post is not available.'));
});

export default router;
