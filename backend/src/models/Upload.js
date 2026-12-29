import mongoose from 'mongoose';

const uploadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
    },
    roomName: {
      type: String,
      maxlength: 100,
    },
    key: {
      type: String,
      required: true,
      unique: true,
    },
    fileName: {
      type: String,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      maxlength: 120,
    },
    fileSize: {
      type: Number,
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
    },
    multipartUploadId: {
      type: String,
      default: null,
    },
    multipartPartSize: {
      type: Number,
      default: null,
    },
    multipartTotalParts: {
      type: Number,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

uploadSchema.index({ userId: 1, createdAt: -1 });

export const Upload = mongoose.model('Upload', uploadSchema);
