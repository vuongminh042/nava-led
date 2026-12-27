import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      required: true,
      index: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length === 2,
        message: 'Cuộc trò chuyện phải có đúng 2 người tham gia',
      },
    },
    // Khoá duy nhất cho cặp người dùng (2 id đã sắp xếp) — tránh tạo trùng hội thoại
    key: { type: String, required: true, unique: true },
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: null },
    lastSender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Số tin nhắn chưa đọc theo từng người tham gia: userId -> count
    unread: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

conversationSchema.statics.buildKey = function buildKey(a, b) {
  return [String(a), String(b)].sort().join(':');
};

export const Conversation = mongoose.model('Conversation', conversationSchema);