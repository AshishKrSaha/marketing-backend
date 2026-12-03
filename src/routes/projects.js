import { Router } from 'express';
import { Project } from '../models/Project.js';
import { adminCrud, findOr404, idOrSlug } from '../utils/crud.js';

const router = Router();

router.get('/', async (req, res) => {
  const filter = { published: true };
  if (req.query.featured === 'true') filter.featured = true;
  res.json(await Project.find(filter).select('-body').sort({ featured: -1, createdAt: -1 }));
});

adminCrud(router, Project, {
  fields: ['title', 'summary', 'body', 'techStack', 'images', 'liveUrl', 'repoUrl', 'featured', 'published'],
  slugFrom: 'title',
});

router.get('/:slug', async (req, res) => {
  const filter = { ...idOrSlug(req.params.slug), ...(req.user?.role !== 'admin' && { published: true }) };
  res.json(await findOr404(Project, filter, 'This project is not available.'));
});

export default router;
