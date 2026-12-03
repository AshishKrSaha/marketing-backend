import { Router } from 'express';
import { MeetingRequest } from '../models/MeetingRequest.js';
import { User } from '../models/User.js';
import { MEETING_STATUSES } from '../models/constants.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { findOr404, isObjectId, pick } from '../utils/crud.js';
import { meetingsIntegration } from '../integrations/meetings.js';
import { Settings } from '../models/Settings.js';
import { ring } from '../realtime.js';

const router = Router();
const populate = [{ path: 'user', select: 'name email phone interest' }];

const toDates = (list) =>
  (Array.isArray(list) ? list : [])
    .map((v) => new Date(v))
    .filter((d) => !Number.isNaN(d.getTime()))
    .slice(0, 3);

// A user asks for a call. The subject is required by the plan.
router.post('/', requireAuth, async (req, res) => {
  const data = pick(req.body, ['subject', 'mode', 'topic', 'message']);
  const meeting = await MeetingRequest.create({
    ...data,
    preferredTimes: toDates(req.body.preferredTimes),
    user: req.user._id,
    initiatedBy: 'user',
    status: 'requested',
  });
  res.status(201).json(meeting);
});

router.get('/mine', requireAuth, async (req, res) => {
  res.json(await MeetingRequest.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

// The user answers an admin invitation, or cancels their own request.
const USER_ACTIONS = {
  accept: { from: ['invited'], to: 'scheduled' },
  decline: { from: ['invited'], to: 'declined' },
  cancel: { from: ['requested', 'invited', 'scheduled'], to: 'cancelled' },
};

router.patch('/mine/:id', requireAuth, async (req, res) => {
  const meeting = await findOr404(MeetingRequest, { _id: req.params.id, user: req.user._id });
  const action = USER_ACTIONS[req.body.action];
  if (!action) throw new HttpError(400, 'Choose accept, decline or cancel.');
  if (!action.from.includes(meeting.status)) {
    throw new HttpError(409, `This meeting is ${meeting.status} and can't be changed that way.`);
  }
  meeting.status = action.to;
  await meeting.save();
  res.json(meeting);
});

router.get('/', requireAdmin, async (req, res) => {
  const filter = MEETING_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
  res.json(await MeetingRequest.find(filter).populate(populate).sort({ createdAt: -1 }).limit(500));
});

// Admin sends a user an invitation for a specific time.
router.post('/invite', requireAdmin, async (req, res) => {
  if (!isObjectId(req.body.user) || !(await User.exists({ _id: req.body.user }))) {
    throw new HttpError(400, 'Choose who to invite.');
  }
  const [scheduledFor] = toDates([req.body.scheduledFor]);
  if (!scheduledFor) throw new HttpError(400, 'Pick a date and time for the meeting.');
  const meeting = await MeetingRequest.create({
    ...pick(req.body, ['subject', 'mode', 'topic', 'message']),
    user: req.body.user,
    scheduledFor,
    initiatedBy: 'admin',
    status: 'invited',
  });
  res.status(201).json(await meeting.populate(populate));
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const meeting = await findOr404(MeetingRequest, { _id: req.params.id });
  meeting.set(pick(req.body, ['status', 'scheduledFor', 'adminNote']));
  if (meeting.status === 'scheduled' && !meeting.scheduledFor) {
    throw new HttpError(400, 'Set a date and time before marking the meeting as scheduled.');
  }
  await meeting.save();
  res.json(await meeting.populate(populate));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const meeting = await findOr404(MeetingRequest, { _id: req.params.id });
  await meeting.deleteOne();
  res.status(204).end();
});

// Network settings for WebRTC (STUN, plus TURN if configured).
router.get('/ice', requireAuth, (_req, res) => {
  res.json({ iceServers: meetingsIntegration.iceServers() });
});

// What the call screen needs: who is on the other side, and the call type.
router.get('/:id/call', requireAuth, async (req, res) => {
  const filter = { _id: req.params.id, ...(req.user.role !== 'admin' && { user: req.user._id }) };
  const meeting = await findOr404(MeetingRequest, filter, 'This call doesn’t exist or isn’t yours.');
  await meeting.populate('user', 'name');
  const settings = await Settings.get();
  res.json({
    id: meeting._id,
    subject: meeting.subject,
    mode: meeting.mode,
    status: meeting.status,
    scheduledFor: meeting.scheduledFor,
    live: Boolean(meeting.call.startedAt && !meeting.call.endedAt),
    callsEnabled: settings.meetings.callsEnabled,
    me: { name: req.user.name, role: req.user.role },
    other: req.user.role === 'admin' ? { name: meeting.user?.name || 'Customer' } : { name: 'The studio' },
  });
});

// Start (or rejoin) the call and ring the other person.
// Admins can start any open meeting straight away; customers can join once it's scheduled.
router.post('/:id/start', requireAuth, async (req, res) => {
  const filter = { _id: req.params.id, ...(req.user.role !== 'admin' && { user: req.user._id }) };
  const meeting = await findOr404(MeetingRequest, filter);
  await meeting.populate('user', 'name');

  const settings = await Settings.get();
  if (!settings.meetings.callsEnabled) throw new HttpError(403, 'In-app calls are switched off in Settings.');
  if (['declined', 'cancelled'].includes(meeting.status)) {
    throw new HttpError(409, `This meeting was ${meeting.status}, so it can’t be started.`);
  }
  const live = meeting.call.startedAt && !meeting.call.endedAt;
  if (req.user.role !== 'admin' && meeting.status !== 'scheduled' && !live) {
    throw new HttpError(409, 'This meeting isn’t confirmed yet. You can join once the studio sets a time.');
  }
  if (req.user.role === 'admin' && ['requested', 'invited'].includes(meeting.status)) {
    meeting.status = 'scheduled';
    meeting.scheduledFor ||= new Date();
  }

  const room = await meetingsIntegration.createRoom(meeting);
  const join = await meetingsIntegration.issueJoinToken(meeting, req.user);
  meeting.call.provider = room.provider;
  meeting.call.roomId = room.roomId;
  await meeting.save();
  ring(meeting, req.user);
  res.json({ ...room, ...join });
});

export default router;
