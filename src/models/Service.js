import mongoose from 'mongoose';

// Software services offered to clients (e-commerce builds, MERN rescues, chatbots...).
const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true },
    summary: { type: String, trim: true, maxlength: 300 },
    details: { type: String, default: '' },
    startingPrice: { type: Number, min: 0 },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Service = mongoose.model('Service', serviceSchema);
