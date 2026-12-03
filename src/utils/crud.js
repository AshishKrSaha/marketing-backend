import mongoose from 'mongoose';
import { requireAdmin } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';

// Copy only whitelisted keys from a request body (prevents mass assignment).
// Empty strings become null so optional refs, numbers and dates can be cleared.
export function pick(source = {}, keys = []) {
  const out = {};
  for (const key of keys) {
    if (source[key] === undefined) continue;
    out[key] = source[key] === '' ? null : source[key];
  }
  return out;
}

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item';
}

export async function uniqueSlug(Model, text, excludeId) {
  const base = slugify(text);
  let slug = base;
  for (let n = 2; await Model.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) }); n += 1) {
    slug = `${base}-${n}`;
  }
  return slug;
}

export const isObjectId = (value) => mongoose.isValidObjectId(value) && /^[a-f0-9]{24}$/i.test(value);

// Find by Mongo id or by slug.
export function idOrSlug(value) {
  return isObjectId(value) ? { _id: value } : { slug: value };
}

export async function findOr404(Model, filter, message = 'Not found.') {
  const doc = await Model.findOne(filter);
  if (!doc) throw new HttpError(404, message);
  return doc;
}

/**
 * Registers admin-only create / update / delete / list-all routes on a router.
 *   GET    /admin/all   every document, including inactive / unpublished
 *   POST   /            create
 *   PATCH  /:id         update
 *   DELETE /:id         delete
 */
export function adminCrud(router, Model, { fields, slugFrom, populate = [] }) {
  router.get('/admin/all', requireAdmin, async (_req, res) => {
    res.json(await Model.find().sort({ createdAt: -1 }).populate(populate));
  });

  router.post('/', requireAdmin, async (req, res) => {
    const data = pick(req.body, fields);
    if (slugFrom) data.slug = await uniqueSlug(Model, req.body.slug || data[slugFrom]);
    const doc = await Model.create(data);
    res.status(201).json(await doc.populate(populate));
  });

  router.patch('/:id', requireAdmin, async (req, res) => {
    const doc = await findOr404(Model, { _id: req.params.id });
    doc.set(pick(req.body, fields));
    if (slugFrom && (req.body.slug || doc.isModified(slugFrom))) {
      doc.slug = await uniqueSlug(Model, req.body.slug || doc[slugFrom], doc._id);
    }
    await doc.save();
    res.json(await doc.populate(populate));
  });

  router.delete('/:id', requireAdmin, async (req, res) => {
    const doc = await findOr404(Model, { _id: req.params.id });
    await doc.deleteOne();
    res.status(204).end();
  });
}
