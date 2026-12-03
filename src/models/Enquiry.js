import mongoose from 'mongoose';
import { ENQUIRY_STATUSES, ENQUIRY_TYPES } from './constants.js';

// One inbox for everything a visitor asks for:
//  design      - "make me this" custom craft / clothing request
//  quote       - software project quote
//  advertising - advertise-your-app request
//  contact     - general message
const enquirySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ENQUIRY_TYPES, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 30 },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    budget: { type: String, trim: true, maxlength: 60 },
    referenceImages: [{ type: String }],
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
    adminNote: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

enquirySchema.index({ type: 1, status: 1, createdAt: -1 });

export const Enquiry = mongoose.model('Enquiry', enquirySchema);
