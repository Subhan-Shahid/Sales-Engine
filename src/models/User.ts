import { Schema, model } from 'mongoose';
import { IUser } from '@/types/models';

interface IUserDocument extends IUser {}

const UserSchema = new Schema<IUserDocument>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'sales-rep'], default: 'sales-rep' },
  photoURL: String,
  settings: {
    salesTarget: Number,
    baseSalary: Number,
    commissionRate: Number
  }
}, { timestamps: true });

export default model<IUserDocument>('User', UserSchema);
