import mongoose from 'mongoose';
import { SHOP_SECTIONS } from './constants.js';

// Past custom work shown in the designs gallery. Not for sale directly:
// customers use it as inspiration and ask for something similar.
const designSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true },
    section: { type: String, enum: SHOP_SECTIONS, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    description: { type: String, trim: true, maxlength: 2000 },
    images: [{ type: String }],
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Design = mongoose.model('Design', designSchema);
