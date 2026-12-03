import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { User } from './models/User.js';
import { MeetingRequest } from './models/MeetingRequest.js';

/**
 * Real-time channel for calls (Socket.IO).
 *
 * The server only *introduces* the two browsers and relays their WebRTC
 * handshake (offer / answer / network candidates). Audio and video then flow
 * directly between the two people; they never pass through this server.
 *
 * Rooms:
 *   user:<id>      every tab of a signed-in user (for ringing)
 *   admins         every admin tab (for ringing when a customer joins)
 *   call:<meeting> the two people in a call (max 2)
 */
let io = null;

function readCookie(header = '', name) {
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export const callRoom = (meetingId) => `call:${meetingId}`;

/** Ring the other side: the customer if an admin started, the admins if a customer did. */
export function ring(meeting, caller) {
  if (!io) return;
  const payload = {
    meetingId: String(meeting._id),
    subject: meeting.subject,
    mode: meeting.mode,
    from: caller.role === 'admin' ? 'The studio' : caller.name,
  };
  if (caller.role === 'admin') io.to(`user:${meeting.user._id || meeting.user}`).emit('call:incoming', payload);
  else io.to('admins').emit('call:incoming', payload);
}

/** Tell both sides a call is over (stops any ringing). */
function announceEnded(meeting) {
  if (!io) return;
  const payload = { meetingId: String(meeting._id) };
  io.to(`user:${meeting.user._id || meeting.user}`).emit('call:ended', payload);
  io.to('admins').emit('call:ended', payload);
}

async function canJoin(user, meetingId) {
  if (!/^[a-f0-9]{24}$/i.test(String(meetingId))) return null;
  const meeting = await MeetingRequest.findById(meetingId).populate('user', 'name');
  if (!meeting) return null;
  const isOwner = meeting.user && String(meeting.user._id) === String(user.id);
  if (user.role !== 'admin' && !isOwner) return null;
  return meeting;
}

export function attachRealtime(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.clientOrigin, credentials: true },
  });

  // Same session cookie as the REST API.
  io.use(async (socket, next) => {
    try {
      const token = readCookie(socket.handshake.headers.cookie, 'token');
      const { sub } = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(sub);
      if (!user) throw new Error('no user');
      socket.data.user = { id: user.id, name: user.name, role: user.role };
      next();
    } catch {
      next(new Error('Sign in to use calls.'));
    }
  });

  io.on('connection', (socket) => {
    const me = socket.data.user;
    socket.join(`user:${me.id}`);
    if (me.role === 'admin') socket.join('admins');

    socket.on('call:join', async ({ meetingId } = {}, ack = () => {}) => {
      try {
        const meeting = await canJoin(me, meetingId);
        if (!meeting) return ack({ error: 'You can’t join this call.' });
        if (['declined', 'cancelled'].includes(meeting.status)) return ack({ error: `This meeting was ${meeting.status}.` });

        const room = callRoom(meetingId);
        const others = (await io.in(room).fetchSockets()).filter((s) => s.id !== socket.id);
        if (others.length >= 2) return ack({ error: 'This call already has two people in it.' });

        socket.join(room);
        socket.data.room = room;
        socket.data.meetingId = String(meetingId);
        socket.to(room).emit('call:peer-joined', { name: me.name, role: me.role });

        if (!meeting.call.startedAt) {
          meeting.call.startedAt = new Date();
          meeting.call.endedAt = null;
          await meeting.save();
        }
        ack({ ok: true, peers: others.map((s) => ({ name: s.data.user.name, role: s.data.user.role })) });
      } catch (err) {
        ack({ error: err.message });
      }
    });

    // WebRTC handshake messages are relayed untouched to the other person.
    socket.on('call:signal', ({ meetingId, data } = {}) => {
      const room = callRoom(meetingId);
      if (socket.rooms.has(room)) socket.to(room).emit('call:signal', { data });
    });

    socket.on('call:decline', async ({ meetingId } = {}) => {
      const meeting = await canJoin(me, meetingId).catch(() => null);
      if (!meeting) return;
      const payload = { meetingId: String(meetingId), by: me.role === 'admin' ? 'The studio' : me.name };
      io.to(callRoom(meetingId)).emit('call:declined', payload);
    });

    const leave = async () => {
      const room = socket.data.room;
      if (!room) return;
      socket.data.room = null;
      socket.leave(room);
      socket.to(room).emit('call:peer-left', { name: me.name });
      const left = await io.in(room).fetchSockets();
      if (left.length === 0) {
        const meeting = await MeetingRequest.findById(socket.data.meetingId).catch(() => null);
        if (meeting) {
          meeting.call.endedAt = new Date();
          await meeting.save();
          announceEnded(meeting);
        }
      }
    };
    socket.on('call:leave', leave);
    socket.on('disconnect', leave);
  });

  return io;
}
