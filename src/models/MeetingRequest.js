import mongoose from 'mongoose';
import { MEETING_MODES, MEETING_STATUSES, MEETING_TOPICS } from './constants.js';

// Video / audio meeting requests between a user and the studio.
//
// Built now:   users request a meeting with a subject; admins schedule, decline,
//              or invite a user for a specific time.
// Planned:     the call itself. `call` is filled in by the meetings integration
//              (see src/integrations/meetings.js and docs/INTEGRATION_PLAN.md).
const meetingRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    mode: { type: String, enum: MEETING_MODES, default: 'video' },
    topic: { type: String, enum: MEETING_TOPICS, default: 'general' },
    message: { type: String, trim: true, maxlength: 2000 },
    preferredTimes: [{ type: Date }],
    initiatedBy: { type: String, enum: ['user', 'admin'], default: 'user' },
    status: { type: String, enum: MEETING_STATUSES, default: 'requested' },
    scheduledFor: { type: Date },
    adminNote: { type: String, trim: true, maxlength: 2000 },
    call: {
      provider: { type: String, default: null },
      roomId: { type: String, default: null },
      startedAt: { type: Date, default: null },
      endedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

export const MeetingRequest = mongoose.model('MeetingRequest', meetingRequestSchema);
