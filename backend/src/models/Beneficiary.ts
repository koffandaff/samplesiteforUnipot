import mongoose, { Schema, Document } from 'mongoose';

export interface IBeneficiary extends Document {
  userId: mongoose.Types.ObjectId;
  accountNumber: string;
  ifscCode: string;
  name: string;
  nickname: string;
  bankName: string;
  transferLimit: number;
  isVerified: boolean;
  status: 'active' | 'blocked';
  createdAt: Date;
  updatedAt: Date;
}

const beneficiarySchema = new Schema<IBeneficiary>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    accountNumber: {
      type: String,
      required: true,
    },
    ifscCode: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    nickname: {
      type: String,
      default: '',
    },
    bankName: {
      type: String,
      required: true,
    },
    transferLimit: {
      type: Number,
      default: 0,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['active', 'blocked'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const r = ret as Record<string, unknown>;
        delete r.__v;
        return r;
      },
    },
  }
);

export const Beneficiary = mongoose.model<IBeneficiary>('Beneficiary', beneficiarySchema);
export default Beneficiary;
