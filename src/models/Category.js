import mongoose from 'mongoose';
import { SHOP_SECTIONS } from './constants.js';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true },
    section: { type: String, enum: SHOP_SECTIONS, required: true },
    description: { type: String, trim: true, maxlength: 400 },
  },
  { timestamps: true }
);

export const Category = mongoose.model('Category', categorySchema);
