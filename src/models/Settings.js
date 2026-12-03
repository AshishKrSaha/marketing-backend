import mongoose from 'mongoose';

// Single document (key: "site") holding editable site-wide settings.
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    contactEmail: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    advertisingIntro: { type: String, trim: true, default: '' },
    youtube: {
      channelUrl: { type: String, trim: true, default: '' },
      channelId: { type: String, trim: true, default: '' },
      feedEnabled: { type: Boolean, default: false }, // planned: pull latest uploads
    },
    roomSharing: {
      url: { type: String, trim: true, default: '' },
      enabled: { type: Boolean, default: false }, // planned: separate service
    },
    meetings: {
      callsEnabled: { type: Boolean, default: true }, // in-app video/audio calls
      provider: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

settingsSchema.statics.get = async function getSettings() {
  const doc = await this.findOneAndUpdate({ key: 'site' }, {}, { upsert: true, new: true, setDefaultsOnInsert: true });
  // Calls became available: switch them on once. Afterwards the admin's choice sticks.
  if (!doc.meetings.provider) {
    doc.meetings.provider = 'webrtc';
    doc.meetings.callsEnabled = true;
    await doc.save();
  }
  return doc;
};

export const Settings = mongoose.model('Settings', settingsSchema);
