import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        maxlength: 30
    },

    bio: { type: String, default: '', maxlength: 200 },

    settings: {
        onlineStatus: { type: Boolean, default: true },
        readReceipts: { type: Boolean, default: true },
        backgroundGradient: { type: String, default: 'midnight-aurora' },
        backgroundPattern: { type: String, default: 'stars' },
    },

    avatarIndex: { type: Number, default: null },
    avatarKey: { type: String, default: null },
    avatarThumbKey: { type: String, default: null },
    avatarUpdatedAt: { type: Date, default: null },
    tokensValidAfter: { type: Date, default: null },
    password: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);