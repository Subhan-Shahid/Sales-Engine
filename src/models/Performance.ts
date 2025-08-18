import { Schema, model } from 'mongoose';
import { IPerformance } from '@/types/models';

const PerformanceSchema = new Schema<IPerformance>({
  employeeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  period: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  salesCount: { type: Number, default: 0 },
  salesAmount: { type: Number, default: 0 },
  commissionEarned: { type: Number, default: 0 },
  leadsConverted: { type: Number, default: 0 },
  targetsMet: { type: Number, default: 0 }
}, { timestamps: true });

export default model<IPerformance>('Performance', PerformanceSchema);
