import mongoose from 'mongoose';

const roomMemberSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    role: {
        type: String,
        enum: ['admin', 'member'],
        default: 'member'
    },
    joinedAt: {
        type: Date,
        default: Date.now
    },
    invitedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
}, { _id: false });

const roomSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    members: [roomMemberSchema],
    isPrivate: {
        type: Boolean,
        default: false
    },
    description: {
        type: String,
        trim: true,
        maxlength: 300,
        default: ''
    },
    inviteCode: {
        type: String,
        unique: true,
        sparse: true
    },
    inviteCodeHash: {
        type: String
    },
    inviteCodeExpires: {
        type: Date
    },
    inviteCodeMaxUses: {
        type: Number,
        default: 0
    },
    inviteCodeUses: {
        type: Number,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
});

roomSchema.index({ name: 'text' });
roomSchema.index({ 'members.userId': 1 });
roomSchema.index({ isPrivate: 1 });
roomSchema.index({ inviteCodeHash: 1 });

// آیا کاربر عضو این اتاق است؟
// داده‌های قدیمی‌تر ممکن است اعضا را به‌صورت ObjectId خام نگه داشته باشند،
// و userId ممکن است populate شده و آبجکت کاربر باشد.
function resolveMemberId(m) {
    if (m == null) return null;
    const raw = m.userId != null ? m.userId : m;
    if (raw == null) return null;
    if (typeof raw === 'object' && raw._id != null) return String(raw._id);
    return String(raw);
}

roomSchema.methods.isMember = function (userId) {
    if (userId == null || userId === '') return false;
    const id = String(userId);
    return (this.members || []).some((m) => resolveMemberId(m) === id);
};

// نقش کاربر در اتاق (یا null اگر عضو نباشد)
roomSchema.methods.memberRole = function (userId) {
    if (userId == null || userId === '') return null;
    const id = String(userId);
    const member = (this.members || []).find((m) => resolveMemberId(m) === id);
    if (!member) return null;
    if (member.userId == null) return 'member';
    return member.role || 'member';
};

export const Room = mongoose.model('Room', roomSchema);
