import { Router } from 'express';
import { Settings } from '../models/Settings.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

// What every visitor is allowed to see.
function publicView(s) {
  return {
    contactEmail: s.contactEmail,
    contactPhone: s.contactPhone,
    advertisingIntro: s.advertisingIntro,
    youtube: { channelUrl: s.youtube.channelUrl, feedEnabled: s.youtube.feedEnabled },
    roomSharing: { url: s.roomSharing.enabled ? s.roomSharing.url : '', enabled: s.roomSharing.enabled },
    meetings: { callsEnabled: s.meetings.callsEnabled },
  };
}

router.get('/', async (_req, res) => {
  res.json(publicView(await Settings.get()));
});

router.get('/admin', requireAdmin, async (_req, res) => {
  res.json(await Settings.get());
});

const EDITABLE = {
  contactEmail: 'string',
  contactPhone: 'string',
  advertisingIntro: 'string',
  'youtube.channelUrl': 'string',
  'youtube.channelId': 'string',
  'youtube.feedEnabled': 'boolean',
  'roomSharing.url': 'string',
  'roomSharing.enabled': 'boolean',
  'meetings.callsEnabled': 'boolean',
  'meetings.provider': 'string',
};

const read = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

router.put('/', requireAdmin, async (req, res) => {
  const settings = await Settings.get();
  for (const [path, type] of Object.entries(EDITABLE)) {
    const value = read(req.body, path);
    if (typeof value === type) settings.set(path, value);
  }
  await settings.save();
  res.json(settings);
});

export default router;
