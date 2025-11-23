import mongoose, { Schema, Document, Model } from 'mongoose';

// User Model
export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

// Curtain Model
export interface ICurtain extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  uuid: string;
  currentPosition: number; // 0-100 percentage
  lastUpdated: Date;
  createdAt: Date;
}

const CurtainSchema = new Schema<ICurtain>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  uuid: {
    type: String,
    required: true,
    unique: true,
  },
  currentPosition: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  lastUpdated: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const Curtain: Model<ICurtain> = mongoose.models.Curtain || mongoose.model<ICurtain>('Curtain', CurtainSchema);

// Schedule Model
export interface ISchedule extends Document {
  userId: mongoose.Types.ObjectId;
  curtainId: mongoose.Types.ObjectId;
  name: string;
  position: number; // 0-100 percentage
  time: string; // HH:mm format
  daysOfWeek: number[]; // 0-6 (Sunday-Saturday)
  enabled: boolean;
  createdAt: Date;
}

const ScheduleSchema = new Schema<ISchedule>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  curtainId: {
    type: Schema.Types.ObjectId,
    ref: 'Curtain',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  position: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  time: {
    type: String,
    required: true,
  },
  daysOfWeek: {
    type: [Number],
    default: [0, 1, 2, 3, 4, 5, 6], // All days by default
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const Schedule: Model<ISchedule> = mongoose.models.Schedule || mongoose.model<ISchedule>('Schedule', ScheduleSchema);
