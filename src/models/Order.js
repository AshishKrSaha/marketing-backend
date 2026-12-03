import mongoose from 'mongoose';
import { ORDER_STATUSES, PAYMENT_STATUSES } from './constants.js';

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1, max: 99 },
  },
  { _id: false }
);

// Orders are recorded now; payment is taken later once a provider is integrated.
const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    total: { type: Number, required: true },
    currency: { type: String, default: 'EUR' },
    note: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: ORDER_STATUSES, default: 'awaiting-payment' },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'not-integrated' },
    adminNote: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
