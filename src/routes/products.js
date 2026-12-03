import { Router } from 'express';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { SHOP_SECTIONS } from '../models/constants.js';
import { adminCrud, findOr404, idOrSlug } from '../utils/crud.js';

const router = Router();
const populate = [{ path: 'category', select: 'name slug section' }];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  const { section, category, featured, q } = req.query;
  const filter = { active: true };
  if (SHOP_SECTIONS.includes(section)) filter.section = section;
  if (featured === 'true') filter.featured = true;
  if (typeof q === 'string' && q.trim()) filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };
  if (typeof category === 'string' && category) {
    const cat = await Category.findOne(idOrSlug(category));
    if (!cat) return res.json([]);
    filter.category = cat._id;
  }
  const limit = Math.min(Number(req.query.limit) || 60, 100);
  res.json(await Product.find(filter).populate(populate).sort({ featured: -1, createdAt: -1 }).limit(limit));
});

adminCrud(router, Product, {
  fields: ['title', 'description', 'price', 'section', 'category', 'images', 'stock', 'madeToOrder', 'featured', 'active'],
  slugFrom: 'title',
  populate,
});

router.get('/:slug', async (req, res) => {
  const filter = { ...idOrSlug(req.params.slug), ...(req.user?.role !== 'admin' && { active: true }) };
  const product = await findOr404(Product, filter, 'This product is not available.');
  res.json(await product.populate(populate));
});

export default router;
