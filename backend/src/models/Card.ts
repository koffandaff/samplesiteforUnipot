import mongoose, { Schema, Document } from 'mongoose';
import { hashData } from '@/security/crypto';

export interface ICard extends Document {
  cardNumber: string;
  cardholderName: string;
  userId: mongoose.Types.ObjectId;
  accountId: mongoose.Types.ObjectId;
  type: 'debit' | 'credit';
  network: 'Visa' | 'Mastercard' | 'RuPay';
  expiryMonth: number;
  expiryYear: number;
  cvv: string;
  pin: string;
  status: 'active' | 'frozen' | 'blocked' | 'replaced';
  isVirtual: boolean;
  dailyLimit: number;
  monthlyLimit: number;
  spentToday: number;
  spentThisMonth: number;
  issuedAt: Date;
  frozenAt: Date | null;
  replacedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const cardSchema = new Schema<ICard>(
  {
    cardNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    cardholderName: {
      type: String,
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    accountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['debit', 'credit'],
      required: true,
    },
    network: {
      type: String,
      enum: ['Visa', 'Mastercard', 'RuPay'],
      required: true,
    },
    expiryMonth: {
      type: Number,
      required: true,
    },
    expiryYear: {
      type: Number,
      required: true,
    },
    cvv: {
      type: String,
      required: true,
    },
    pin: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'frozen', 'blocked', 'replaced'],
      default: 'active',
    },
    isVirtual: {
      type: Boolean,
      default: false,
    },
    dailyLimit: {
      type: Number,
      default: 50000,
    },
    monthlyLimit: {
      type: Number,
      default: 500000,
    },
    spentToday: {
      type: Number,
      default: 0,
    },
    spentThisMonth: {
      type: Number,
      default: 0,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    frozenAt: {
      type: Date,
      default: null,
    },
    replacedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const r = ret as Record<string, unknown>;
        delete r.cvv;
        delete r.pin;
        delete r.__v;
        return r;
      },
    },
  }
);

cardSchema.pre('save', function (next) {
  if (this.isModified('cardNumber')) {
    this.cardNumber = hashData(this.cardNumber);
  }
  if (this.isModified('cvv')) {
    this.cvv = hashData(this.cvv);
  }
  if (this.isModified('pin')) {
    this.pin = hashData(this.pin);
  }
  next();
});

export const Card = mongoose.model<ICard>('Card', cardSchema);
export default Card;
