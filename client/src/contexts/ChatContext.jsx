import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from './AuthContext';
import { getRealtimeSocket, reconnectRealtime } from '../hooks/useRealtime';

const ChatContext = createContext(null);

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}

export function ChatProvider({ children }) {
  const { user, isAdmin } = useAuth();
  const userId = user?._id || null;

  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState({}); // conversationId -> tên người đang gõ

  const activeIdRef = useRef(null);
  const isOpenRef = useRef(false);
  const conversationsRef = useRef([]);
  const typingTimer = useRef(null);

  activeIdRef.current = activeId;
  isOpenRef.current = isOpen;
  conversationsRef.current = conversations;

  const loadConversations = useCallback(async () => {
    if (!userId) return;
    setLoadingConversations(true);
    try {
      const { data } = await api.get('/chat/conversations');
      setConversations(data.items || []);
    } catch {
      // im lặng — không làm phiền người dùng
    } finally {
      setLoadingConversations(false);
    }
  }, [userId]);

  const markRead = useCallback(async (conversationId) => {
    try {
      await api.post(`/chat/conversations/${conversationId}/read`);
      setConversations((prev) =>
        prev.map((c) => (c._id === conversationId ? { ...c, unread: 0 } : c))
      );
    } catch {
      // im lặng
    }
  }, []);

  const openConversation = useCallback(async (conversationId) => {
    setActiveId(conversationId);
    setLoadingMessages(true);
    try {
      const { data } = await api.get(`/chat/conversations/${conversationId}/messages`, {
        params: { limit: 100 },
      });
      setMessages(data.items || []);
      if (data.conversation) {
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, ...data.conversation, unread: 0 } : c))
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Không tải được tin nhắn.'));
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const startConversation = useCallback(
    async (targetUserId = '') => {
      try {
        const { data } = await api.post('/chat/conversations', { userId: targetUserId });
        const conv = data.item;
        setConversations((prev) => (prev.some((c) => c._id === conv._id) ? prev : [conv, ...prev]));
        await openConversation(conv._id);
        return conv;
      } catch (err) {
        toast.error(getErrorMessage(err, 'Không mở được cuộc trò chuyện.'));
        return null;
      }
    },
    [openConversation]
  );

  const openChat = useCallback(
    (conversationId) => {
      setIsOpen(true);
      loadConversations();
      if (conversationId) openConversation(conversationId);
    },
    [loadConversations, openConversation]
  );

  const closeChat = useCallback(() => setIsOpen(false), []);

  const sendMessage = useCallback(async (body) => {
    const conversationId = activeIdRef.current;
    const text = String(body || '').trim();
    if (!conversationId || !text) return false;
    setSending(true);
    try {
      const { data } = await api.post(`/chat/conversations/${conversationId}/messages`, {
        body: text,
      });
      const message = data.message;
      setMessages((prev) => (prev.some((m) => m._id === message._id) ? prev : [...prev, message]));
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Không gửi được tin nhắn.'));
      return false;
    } finally {
      setSending(false);
    }
  }, []);

  const toggleReaction = useCallback(async (messageId, emoji) => {
    try {
      const { data } = await api.post(`/chat/messages/${messageId}/reactions`, { emoji });
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, reactions: data.reactions } : m))
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Không thể thả cảm xúc.'));
    }
  }, []);

  // Xoá toàn bộ đoạn chat (hội thoại + tất cả tin nhắn)
  const deleteConversation = useCallback(async (conversationId) => {
    if (!conversationId) return false;
    try {
      await api.delete(`/chat/conversations/${conversationId}`);
      setConversations((prev) => prev.filter((c) => c._id !== conversationId));
      if (activeIdRef.current === conversationId) {
        setActiveId(null);
        setMessages([]);
      }
      toast.success('Đã xoá toàn bộ đoạn chat.');
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Không xoá được cuộc trò chuyện.'));
      return false;
    }
  }, []);

  const notifyTyping = useCallback(() => {
    const conversationId = activeIdRef.current;
    if (!conversationId) return;
    const conv = conversationsRef.current.find((c) => c._id === conversationId);
    const to = conv?.other?._id;
    const socket = getRealtimeSocket();
    if (!to || !socket) return;

    socket.emit('chat:typing', { to, conversationId, name: user?.name || '', isTyping: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socket.emit('chat:typing', { to, conversationId, name: user?.name || '', isTyping: false });
    }, 1800);
  }, [user]);

  // Đăng xuất → dọn sạch state chat
  useEffect(() => {
    if (userId) return;
    setIsOpen(false);
    setConversations([]);
    setMessages([]);
    setActiveId(null);
    setTyping({});
  }, [userId]);

  // Đăng nhập → kết nối lại socket (để join phòng user:<id>) + lắng nghe sự kiện chat
  useEffect(() => {
    if (!userId) return undefined;

    reconnectRealtime();
    loadConversations();
    const socket = getRealtimeSocket();

    const onMessage = (payload) => {
      const message = payload?.message;
      const conversationId = payload?.conversationId || String(message?.conversation || '');
      if (!message || !conversationId) return;

      const mine = String(message.sender?._id || message.sender) === String(userId);
      const viewing = activeIdRef.current === conversationId && isOpenRef.current;

      if (activeIdRef.current === conversationId) {
        setMessages((prev) => (prev.some((m) => m._id === message._id) ? prev : [...prev, message]));
        if (viewing && !mine) markRead(conversationId);
      }

      setConversations((prev) => {
        if (!prev.some((c) => c._id === conversationId)) {
          loadConversations();
          return prev;
        }
        return prev
          .map((c) =>
            c._id === conversationId
              ? {
                  ...c,
                  lastMessage: message.body,
                  lastMessageAt: message.createdAt,
                  lastSender: message.sender?._id || message.sender,
                  unread: mine || viewing ? 0 : Number(c.unread || 0) + 1,
                }
              : c
          )
          .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
      });

      if (!viewing && !mine) {
        toast(`${message.sender?.name || 'Tin nhắn mới'}: ${message.body}`, { icon: '💬' });
      }
    };

    const onConversationUpdated = (payload) => {
      const { conversationId, lastMessage, lastMessageAt, lastSender, unreadByUser } = payload || {};
      if (!conversationId) return;
      setConversations((prev) =>
        prev.map((c) => {
          if (c._id !== conversationId) return c;
          const nextUnread = unreadByUser ? Number(unreadByUser[String(userId)] || 0) : c.unread;
          return {
            ...c,
            lastMessage: lastMessage ?? c.lastMessage,
            lastMessageAt: lastMessageAt ?? c.lastMessageAt,
            lastSender: lastSender ?? c.lastSender,
            unread: nextUnread,
          };
        })
      );
    };

    const onReaction = (payload) => {
      const { messageId, reactions } = payload || {};
      if (!messageId) return;
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
    };

    const onTyping = (payload) => {
      const { conversationId, name, isTyping } = payload || {};
      if (!conversationId) return;
      setTyping((prev) => {
        const next = { ...prev };
        if (isTyping) next[conversationId] = name || 'Người dùng';
        else delete next[conversationId];
        return next;
      });
    };

    const onConversationDeleted = (payload) => {
      const { conversationId, deletedBy } = payload || {};
      if (!conversationId) return;
      setConversations((prev) => prev.filter((c) => c._id !== conversationId));
      if (activeIdRef.current === conversationId) {
        setActiveId(null);
        setMessages([]);
      }
      if (String(deletedBy) !== String(userId)) {
        toast('Đoạn chat đã bị xoá.', { icon: '🗑️' });
      }
    };

    socket.on('chat:message', onMessage);
    socket.on('chat:conversation-updated', onConversationUpdated);
    socket.on('chat:reaction', onReaction);
    socket.on('chat:typing', onTyping);
    socket.on('chat:conversation-deleted', onConversationDeleted);

    return () => {
      socket.off('chat:message', onMessage);
      socket.off('chat:conversation-updated', onConversationUpdated);
      socket.off('chat:reaction', onReaction);
      socket.off('chat:typing', onTyping);
      socket.off('chat:conversation-deleted', onConversationDeleted);
      clearTimeout(typingTimer.current);
    };
  }, [userId, loadConversations, markRead]);

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + Number(c.unread || 0), 0),
    [conversations]
  );

  const value = useMemo(
    () => ({
      isOpen,
      isAdmin: Boolean(isAdmin),
      conversations,
      loadingConversations,
      activeId,
      messages,
      loadingMessages,
      sending,
      typing,
      unreadTotal,
      openChat,
      closeChat,
      openConversation,
      startConversation,
      sendMessage,
      toggleReaction,
      deleteConversation,
      notifyTyping,
      loadConversations,
      setActiveId,
    }),
    [
      isOpen,
      isAdmin,
      conversations,
      loadingConversations,
      activeId,
      messages,
      loadingMessages,
      sending,
      typing,
      unreadTotal,
      openChat,
      closeChat,
      openConversation,
      startConversation,
      sendMessage,
      toggleReaction,
      deleteConversation,
      notifyTyping,
      loadConversations,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}