import mongoose, { Schema, Document } from 'mongoose';
import { hashData } from '@/security/crypto';

export interface IOtpToken extends Document {
  identifier: string;
  otp: string;
  type: 'login' | 'register' | 'forgot_password' | 'transaction';
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  isUsed: boolean;
  createdAt: Date;
}

const otpTokenSchema = new Schema<IOtpToken>(
  {
    identifier: {
      type: String,
      required: true,
      index: true,
    },
    otp: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['login', 'register', 'forgot_password', 'transaction'],
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    isUsed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        const r = ret as Record<string, unknown>;
        delete r.otp;
        delete r.__v;
        return r;
      },
    },
  }
);

otpTokenSchema.pre('save', function (next) {
  if (this.isModified('otp')) {
    this.otp = hashData(this.otp);
  }
  next();
});

otpTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpToken = mongoose.model<IOtpToken>('OtpToken', otpTokenSchema);
export default OtpToken;
