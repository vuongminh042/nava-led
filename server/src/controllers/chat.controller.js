import { ChatMessage } from '../models/ChatMessage.js';
import { Conversation } from '../models/Conversation.js';
import { User } from '../models/User.js';

const PUBLIC_USER = 'name email phone avatar role';

// Tên hiển thị ẩn danh cho khách hàng khi nhân viên/admin trả lời
export const ADMIN_DISPLAY_NAME = 'Quản trị viên';

function participantIds(conv) {
  return (conv.participants || []).map((p) => String(p._id || p));
}

function emitToUsers(io, userIds, event, payload) {
  if (!io) return;
  userIds.forEach((id) => io.to(`user:${id}`).emit(event, payload));
}

// Ẩn danh tính admin khi người xem là khách hàng (chỉ admin mới thấy tên thật của nhau)
function maskUser(user, viewerIsAdmin) {
  if (!user) return null;
  if (viewerIsAdmin || user.role !== 'admin') return user;
  return {
    _id: user._id,
    name: ADMIN_DISPLAY_NAME,
    role: 'admin',
    email: '',
    phone: '',
    avatar: { url: '', publicId: '' },
  };
}

function serializeConversation(doc, viewer) {
  const viewerId = String(viewer._id);
  const viewerIsAdmin = viewer.role === 'admin';
  const conv = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const others = (conv.participants || []).filter((p) => String(p._id) !== viewerId);
  const unreadMap = conv.unread || {};
  return {
    _id: conv._id,
    other: maskUser(others[0] || null, viewerIsAdmin),
    lastMessage: conv.lastMessage || '',
    lastMessageAt: conv.lastMessageAt || null,
    lastSender: conv.lastSender || null,
    unread: Number(unreadMap[viewerId] || 0),
    updatedAt: conv.updatedAt,
  };
}

// Đánh dấu toàn bộ tin nhắn trong hội thoại là đã đọc (phía người dùng hiện tại)
async function markConversationRead(conv, userId) {
  await ChatMessage.updateMany(
    { conversation: conv._id, sender: { $ne: userId }, readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  );
  if (conv.unread && Number(conv.unread.get(String(userId)) || 0) > 0) {
    conv.unread.set(String(userId), 0);
    await conv.save();
  }
}

// GET /api/chat/conversations — danh sách hội thoại (admin thấy tất cả, khách chỉ thấy của mình)
export async function listConversations(req, res) {
  const viewerId = req.user._id;
  const filter = req.user.role === 'admin' ? {} : { participants: viewerId };

  const items = await Conversation.find(filter)
    .populate('participants', PUBLIC_USER)
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .limit(100)
    .lean();

  res.json({ items: items.map((c) => serializeConversation(c, req.user)) });
}

// POST /api/chat/conversations — lấy hoặc tạo hội thoại (body: { userId? })
export async function getOrCreateConversation(req, res) {
  const me = req.user;
  let targetId = String(req.validated?.userId || '').trim();

  if (!targetId) {
    // Khách nhắn cho bộ phận hỗ trợ → chọn admin đang hoạt động đầu tiên
    const support = await User.findOne({ role: 'admin', isActive: true })
      .sort({ createdAt: 1 })
      .select('_id');
    if (!support) return res.status(404).json({ message: 'Hiện chưa có nhân viên hỗ trợ nào.' });
    targetId = String(support._id);
  }

  if (targetId === String(me._id)) {
    return res.status(400).json({ message: 'Không thể tự nhắn tin cho chính mình.' });
  }
  if (!/^[0-9a-fA-F]{24}$/.test(targetId)) {
    return res.status(400).json({ message: 'Người dùng không hợp lệ.' });
  }

  const target = await User.findById(targetId).select(PUBLIC_USER);
  if (!target) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

  const key = Conversation.buildKey(me._id, target._id);
  const conv = await Conversation.findOneAndUpdate(
    { key },
    { $setOnInsert: { key, participants: [me._id, target._id], unread: {} } },
    { new: true, upsert: true }
  ).populate('participants', PUBLIC_USER);

  res.json({ item: serializeConversation(conv, me) });
}

// GET /api/chat/conversations/:id/messages — tin nhắn của hội thoại + đánh dấu đã đọc
export async function listMessages(req, res) {
  const viewerId = req.user._id;
  const conv = await Conversation.findById(req.params.id).populate('participants', PUBLIC_USER);
  if (!conv) return res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện.' });

  const isParticipant = participantIds(conv).includes(String(viewerId));
  if (!isParticipant && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Bạn không có quyền truy cập cuộc trò chuyện này.' });
  }

  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
  const raw = await ChatMessage.find({ conversation: conv._id })
    .populate('sender', PUBLIC_USER)
    .sort({ createdAt: 1 })
    .limit(limit)
    .lean();

  // Ẩn danh tính admin với khách hàng (chỉ admin mới thấy tên thật)
  const viewerIsAdmin = req.user.role === 'admin';
  const items = raw.map((m) => ({ ...m, sender: maskUser(m.sender, viewerIsAdmin) }));

  await markConversationRead(conv, viewerId);

  res.json({ items, conversation: serializeConversation(conv, req.user) });
}

// POST /api/chat/conversations/:id/messages — gửi tin nhắn mới
export async function sendMessage(req, res) {
  const viewerId = req.user._id;
  const { body } = req.validated;

  const conv = await Conversation.findById(req.params.id);
  if (!conv) return res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện.' });

  const ids = participantIds(conv);
  const isParticipant = ids.includes(String(viewerId));
  if (!isParticipant && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Bạn không có quyền gửi tin nhắn trong cuộc trò chuyện này.' });
  }

  const message = await ChatMessage.create({
    conversation: conv._id,
    sender: viewerId,
    body,
    readBy: [viewerId],
  });
  await message.populate('sender', PUBLIC_USER);

  conv.lastMessage = body;
  conv.lastMessageAt = message.createdAt;
  conv.lastSender = viewerId;

  const unreadByUser = {};
  ids.forEach((id) => {
    const next = id === String(viewerId) ? 0 : Number(conv.unread.get(id) || 0) + 1;
    conv.unread.set(id, next);
    unreadByUser[id] = next;
  });
  await conv.save();

  const io = req.app.get('io');
  const plainMessage = message.toObject();

  // Mỗi người nhận có bản tin riêng — khách hàng không thấy danh tính admin
  const roles = await User.find({ _id: { $in: ids } }).select('role').lean();
  const isAdminById = new Map(roles.map((u) => [String(u._id), u.role === 'admin']));

  ids.forEach((id) => {
    if (!io) return;
    const recipientIsAdmin = isAdminById.get(id) === true;
    io.to(`user:${id}`).emit('chat:message', {
      conversationId: String(conv._id),
      message: { ...plainMessage, sender: maskUser(plainMessage.sender, recipientIsAdmin) },
    });
  });

  emitToUsers(io, ids, 'chat:conversation-updated', {
    conversationId: String(conv._id),
    lastMessage: conv.lastMessage,
    lastMessageAt: conv.lastMessageAt,
    lastSender: String(viewerId),
    unreadByUser,
  });

  res.status(201).json({ message: plainMessage });
}

// POST /api/chat/conversations/:id/read — đánh dấu đã đọc
export async function markRead(req, res) {
  const viewerId = req.user._id;
  const conv = await Conversation.findById(req.params.id);
  if (!conv) return res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện.' });

  const ids = participantIds(conv);
  if (!ids.includes(String(viewerId)) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Bạn không có quyền truy cập cuộc trò chuyện này.' });
  }

  await markConversationRead(conv, viewerId);

  const unreadByUser = {};
  ids.forEach((id) => {
    unreadByUser[id] = id === String(viewerId) ? 0 : Number(conv.unread.get(id) || 0);
  });
  emitToUsers(req.app.get('io'), ids, 'chat:conversation-updated', {
    conversationId: String(conv._id),
    lastMessage: conv.lastMessage,
    lastMessageAt: conv.lastMessageAt,
    lastSender: conv.lastSender ? String(conv.lastSender) : null,
    unreadByUser,
  });

  res.json({ ok: true });
}

// POST /api/chat/messages/:id/reactions — thả / bỏ cảm xúc cho tin nhắn
export async function toggleReaction(req, res) {
  const userId = String(req.user._id);
  const { emoji } = req.validated;

  const message = await ChatMessage.findById(req.params.id);
  if (!message) return res.status(404).json({ message: 'Không tìm thấy tin nhắn.' });

  const index = message.reactions.findIndex(
    (r) => r.emoji === emoji && String(r.user) === userId
  );
  if (index >= 0) {
    message.reactions.splice(index, 1);
  } else {
    message.reactions.push({ emoji, user: userId });
  }
  await message.save();

  const reactions = message.reactions.map((r) => ({ emoji: r.emoji, user: String(r.user) }));
  const conv = await Conversation.findById(message.conversation).select('participants');
  const ids = conv ? participantIds(conv) : [];

  emitToUsers(req.app.get('io'), ids, 'chat:reaction', {
    messageId: String(message._id),
    conversationId: String(message.conversation),
    reactions,
  });

  res.json({ messageId: String(message._id), reactions });
}

// GET /api/chat/unread-count — tổng số tin nhắn chưa đọc của người dùng hiện tại
export async function getUnreadCount(req, res) {
  const viewerId = String(req.user._id);
  const filter = req.user.role === 'admin' ? {} : { participants: req.user._id };
  const items = await Conversation.find(filter).select('unread').lean();

  let total = 0;
  items.forEach((c) => {
    total += Number((c.unread || {})[viewerId] || 0);
  });

  res.json({ total });
}

// DELETE /api/chat/conversations/:id — xoá toàn bộ hội thoại (cả tin nhắn)
export async function deleteConversation(req, res) {
  const viewerId = req.user._id;
  const conv = await Conversation.findById(req.params.id);
  if (!conv) return res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện.' });

  const ids = participantIds(conv);
  if (!ids.includes(String(viewerId)) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Bạn không có quyền xoá cuộc trò chuyện này.' });
  }

  await ChatMessage.deleteMany({ conversation: conv._id });
  await conv.deleteOne();

  emitToUsers(req.app.get('io'), ids, 'chat:conversation-deleted', {
    conversationId: String(conv._id),
    deletedBy: String(viewerId),
  });

  res.json({ ok: true, conversationId: String(conv._id) });
}