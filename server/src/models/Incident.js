import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['low', 'medium', 'high', 'critical'];
export const INCIDENT_STATUSES = ['investigating', 'identified', 'monitoring', 'resolved'];

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    resourceType: { type: String, default: 'auto' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const timelineUpdateSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      required: true,
    },
    message: {
      type: String,
      required: [true, 'Update message is required'],
      trim: true,
      maxlength: [500, 'Update message cannot exceed 500 characters'],
    },
    author: {
      type: String,
      trim: true,
      default: 'On-Call Engineer',
      maxlength: [60, 'Author cannot exceed 60 characters'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Linked service is required'],
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      default: 'medium',
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'investigating',
    },
    reportedBy: {
      type: String,
      required: [true, 'Reporter name is required'],
      trim: true,
      maxlength: [60, 'Reporter name cannot exceed 60 characters'],
    },
    updates: {
      type: [timelineUpdateSchema],
      default: [],
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ service: 1 });

export const Incident = mongoose.model('Incident', incidentSchema);
