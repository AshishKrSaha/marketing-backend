import { env } from '../config/env.js';

/**
 * Video & audio calls, built in: browser-to-browser WebRTC with signalling
 * over Socket.IO (see src/realtime.js). No third-party account needed.
 *
 * Network note: STUN lets most browsers find each other. On strict networks
 * (some corporate / mobile) a TURN relay is needed. Set TURN_URL,
 * TURN_USERNAME and TURN_CREDENTIAL in .env to add one (e.g. a self-hosted
 * coturn, or a hosted TURN service). Swap this adapter for LiveKit, Daily or
 * Twilio later if you need group calls or recording.
 */
export const meetingsIntegration = {
  ready: true,
  provider: 'webrtc',

  async createRoom(meeting) {
    return { provider: 'webrtc', roomId: String(meeting._id) };
  },

  async issueJoinToken(meeting) {
    return { joinUrl: `/call/${meeting._id}` };
  },

  iceServers() {
    const servers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
    if (env.turnUrl) {
      servers.push({ urls: env.turnUrl.split(',').map((u) => u.trim()), username: env.turnUsername, credential: env.turnCredential });
    }
    return servers;
  },
};
