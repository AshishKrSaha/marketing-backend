import mongoose from 'mongoose';

// Portfolio of software projects the studio has delivered.
const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true },
    summary: { type: String, trim: true, maxlength: 300 },
    body: { type: String, default: '' },
    techStack: [{ type: String, trim: true }],
    images: [{ type: String }],
    liveUrl: { type: String, trim: true },
    repoUrl: { type: String, trim: true },
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Project = mongoose.model('Project', projectSchema);
