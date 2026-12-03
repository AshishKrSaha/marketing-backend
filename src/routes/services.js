import { Router } from 'express';
import { Service } from '../models/Service.js';
import { adminCrud } from '../utils/crud.js';

const router = Router();

router.get('/', async (_req, res) => {
  res.json(await Service.find({ active: true }).sort({ order: 1, title: 1 }));
});

adminCrud(router, Service, {
  fields: ['title', 'summary', 'details', 'startingPrice', 'order', 'active'],
  slugFrom: 'title',
});

export default router;
