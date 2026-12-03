import { Router } from 'express';
import { Category } from '../models/Category.js';
import { SHOP_SECTIONS } from '../models/constants.js';
import { adminCrud } from '../utils/crud.js';

const router = Router();

router.get('/', async (req, res) => {
  const filter = SHOP_SECTIONS.includes(req.query.section) ? { section: req.query.section } : {};
  res.json(await Category.find(filter).sort({ name: 1 }));
});

adminCrud(router, Category, { fields: ['name', 'section', 'description'], slugFrom: 'name' });

export default router;
