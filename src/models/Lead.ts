import { Schema, model } from 'mongoose';
import { ILead } from '@/types/models';

const LeadSchema = new Schema<ILead>({
  clientName: { type: String, required: true },
  projectName: { type: String, required: true },
  estimatedValue: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['new', 'contacted', 'proposal', 'won', 'lost'],
    default: 'new'
  },
  followUpDate: Date,
  clientEmail: String,
  phone: String,
  address: String,
  employeeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  notes: String,
  advanceAmount: Number,
  commissionEligible: { type: Boolean, default: false }
}, { timestamps: true });

export default model<ILead>('Lead', LeadSchema);
