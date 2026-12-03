import { Router } from 'express';
import { Design } from '../models/Design.js';
import { SHOP_SECTIONS } from '../models/constants.js';
import { adminCrud } from '../utils/crud.js';

const router = Router();
const populate = [{ path: 'category', select: 'name slug section' }];

router.get('/', async (req, res) => {
  const filter = { published: true };
  if (SHOP_SECTIONS.includes(req.query.section)) filter.section = req.query.section;
  const limit = Math.min(Number(req.query.limit) || 60, 100);
  res.json(await Design.find(filter).populate(populate).sort({ featured: -1, createdAt: -1 }).limit(limit));
});

adminCrud(router, Design, {
  fields: ['title', 'section', 'category', 'description', 'images', 'featured', 'published'],
  slugFrom: 'title',
  populate,
});

export default router;
