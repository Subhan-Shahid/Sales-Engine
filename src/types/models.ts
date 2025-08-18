import { Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'sales-rep';
  photoURL?: string;
  settings?: {
    salesTarget: number;
    baseSalary: number;
    commissionRate: number;
  };
}

export interface ILead extends Document {
  clientName: string;
  projectName: string;
  estimatedValue: number;
  status: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
  followUpDate?: Date;
  clientEmail?: string;
  phone?: string;
  address?: string;
  employeeId: string | IUser;
  notes?: string;
  advanceAmount?: number;
  commissionEligible: boolean;
}

export interface ISale extends Document {
  leadId: string | ILead;
  employeeId: string | IUser;
  projectName: string;
  clientName: string;
  totalAmount: number;
  advanceAmount: number;
  commissionAmount: number;
  isVerified: boolean;
  paymentStatus: 'pending' | 'partial' | 'complete';
  deliveryDate?: Date;
  notes?: string;
}

export interface IPerformance extends Document {
  employeeId: string | IUser;
  period: 'daily' | 'weekly' | 'monthly';
  startDate: Date;
  endDate: Date;
  salesCount: number;
  salesAmount: number;
  commissionEarned: number;
  leadsConverted: number;
  targetsMet: number;
}
