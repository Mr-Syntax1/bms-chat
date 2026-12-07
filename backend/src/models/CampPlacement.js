import mongoose from 'mongoose';

// ---------------------------------------------------------------------------
// CampPlacement — چیدمان پایدار کمپ برای هر اتاق (فاز ۴)
//
// هر اتاق یک سند دارد که آرایه‌ی آیتم‌های چیدمان (decor) را نگه می‌دارد.
// کلید یکتا: roomKey = sanitizeRoomName(نام اتاق) تا نام‌های مختلف با فاصله/
// کاراکتر خاص به هم قاطی نشوند.
// ---------------------------------------------------------------------------
const placementItemSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true },
    id: { type: String, required: true },
    x: { type: Number, required: true },
    z: { type: Number, required: true },
    rotation: { type: Number, default: 0 },
    scale: { type: Number, default: 1 },
    ownerId: { type: String, default: 'local' },
  },
  { _id: false }
);

const campPlacementSchema = new mongoose.Schema(
  {
    roomKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
      maxlength: 100,
    },
    // نام اصلی اتاق برای نمایش/دیباگ
    roomName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    items: {
      type: [placementItemSchema],
      default: [],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true }
);

// سقف ایمنی سند: بیش از ۱۵۰ آیتم هرگز ذخیره نمی‌شود
campPlacementSchema.pre('save', function limitItems(next) {
  if (Array.isArray(this.items) && this.items.length > 150) {
    this.items = this.items.slice(-150);
  }
  next();
});

export const CampPlacement = mongoose.model('CampPlacement', campPlacementSchema);
