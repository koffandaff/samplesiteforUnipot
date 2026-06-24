import mongoose, { Schema, Document } from 'mongoose';

export interface IDevice extends Document {
  userId: mongoose.Types.ObjectId;
  deviceName: string;
  deviceType: string;
  os: string;
  browser: string;
  ipAddress: string;
  isTrusted: boolean;
  lastUsedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const deviceSchema = new Schema<IDevice>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    deviceName: {
      type: String,
      default: '',
    },
    deviceType: {
      type: String,
      default: '',
    },
    os: {
      type: String,
      default: '',
    },
    browser: {
      type: String,
      default: '',
    },
    ipAddress: {
      type: String,
      default: '',
    },
    isTrusted: {
      type: Boolean,
      default: false,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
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

export const Device = mongoose.model<IDevice>('Device', deviceSchema);
export default Device;
