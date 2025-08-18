import { Schema, model } from 'mongoose';
import { ISale } from '@/types/models';

interface SaleDocument extends ISale {}

const SaleSchema = new Schema<SaleDocument>({
  leadId: { type: Schema.Types.ObjectId, ref: 'Lead', required: true },
  employeeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  projectName: { type: String, required: true },
  clientName: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  advanceAmount: { type: Number, required: true },
  commissionAmount: { type: Number, required: true },
  isVerified: { type: Boolean, default: false },
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'partial', 'complete'],
    default: 'pending'
  },
  deliveryDate: Date,
  notes: String
}, { timestamps: true });

export default model<SaleDocument>('Sale', SaleSchema);
