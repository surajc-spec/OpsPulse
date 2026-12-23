import mongoose from 'mongoose';

export const SERVICE_ENVIRONMENTS = ['production', 'staging', 'development'];
export const SERVICE_STATUSES = ['operational', 'degraded', 'outage', 'maintenance'];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [80, 'Service name cannot exceed 80 characters'],
    },
    environment: {
      type: String,
      enum: SERVICE_ENVIRONMENTS,
      default: 'production',
    },
    owner: {
      type: String,
      required: [true, 'Owner team or person is required'],
      trim: true,
      maxlength: [60, 'Owner name cannot exceed 60 characters'],
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
      default: 'operational',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ name: 1, environment: 1 }, { unique: true });

export const Service = mongoose.model('Service', serviceSchema);
