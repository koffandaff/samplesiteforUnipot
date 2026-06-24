import mongoose, { Schema, Document } from 'mongoose';

export interface IAccount extends Document {
  accountNumber: string;
  userId: mongoose.Types.ObjectId;
  type: 'savings' | 'current';
  balance: number;
  currency: string;
  status: 'active' | 'frozen' | 'closed';
  branchCode: string;
  ifscCode: string;
  openedAt: Date;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const accountSchema = new Schema<IAccount>(
  {
    accountNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['savings', 'current'],
      required: true,
    },
    balance: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    status: {
      type: String,
      enum: ['active', 'frozen', 'closed'],
      default: 'active',
    },
    branchCode: {
      type: String,
      required: true,
    },
    ifscCode: {
      type: String,
      required: true,
    },
    openedAt: {
      type: Date,
      default: Date.now,
    },
    closedAt: {
      type: Date,
      default: null,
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

export const Account = mongoose.model<IAccount>('Account', accountSchema);
export default Account;
