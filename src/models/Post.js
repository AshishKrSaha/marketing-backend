import mongoose from 'mongoose';
import { POST_SECTIONS } from './constants.js';

// Journal / blog entries: making-of stories, care guides, project write-ups.
const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true },
    excerpt: { type: String, trim: true, maxlength: 300 },
    body: { type: String, default: '' },
    coverImage: { type: String },
    images: [{ type: String }],
    section: { type: String, enum: POST_SECTIONS, default: 'general' },
    published: { type: Boolean, default: false },
    publishedAt: { type: Date },
  },
  { timestamps: true }
);

postSchema.pre('save', async function stampPublished() {
  if (this.isModified('published') && this.published && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});

export const Post = mongoose.model('Post', postSchema);
