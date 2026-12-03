import mongoose from 'mongoose';
import { SHOP_SECTIONS } from './constants.js';

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true },
    description: { type: String, trim: true, maxlength: 5000 },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'EUR' },
    section: { type: String, enum: SHOP_SECTIONS, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    images: [{ type: String }],
    stock: { type: Number, min: 0 },
    madeToOrder: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ section: 1, category: 1, active: 1 });

export const Product = mongoose.model('Product', productSchema);
