import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Plus, Search, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useChat } from '../../contexts/ChatContext';
import { api } from '../../lib/api';
import { ConfirmDialog, Spinner } from '../ui/Common';

const QUICK_EMOJIS = ['👍', '❤️', '😄', '😮', '😢', '🙏'];

function timeOf(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function Avatar({ user, size = 'md' }) {
  const cls = size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-8 w-8 text-xs';
  if (user?.avatar?.url) {
    return <img src={user.avatar.url} alt={user.name || 'Avatar'} className={`${cls} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span className={`${cls} flex shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-bold text-[var(--accent-text)]`}>
      {(user?.name || 'U').charAt(0).toUpperCase()}
    </span>
  );
}

function ReactionArea({ messageId, mine, reactions, pickerOpen, onPick, onToggle }) {
  if (!pickerOpen && (!reactions || reactions.length === 0)) return null;
  const align = mine ? 'justify-end' : 'justify-start';
  return (
    <div className="space-y-1">
      {pickerOpen && (
        <div className={`flex flex-wrap gap-1 ${align}`}>
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onPick(emoji)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-sm transition hover:scale-110"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
      {reactions && reactions.length > 0 && (
        <div className={`flex flex-wrap gap-1 ${align}`}>
          {reactions.map((r) => (
            <button
              key={r.emoji}
              type="button"
              onClick={() => onToggle(messageId, r.emoji)}
              className={`rounded-full border px-1.5 py-0.5 text-[11px] transition ${
                r.mine
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {r.emoji} {r.count}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChatPanel({ embedded = false }) {
  const { user } = useAuth();
  const {
    isAdmin,
    conversations,
    loadingConversations,
    activeId,
    messages,
    loadingMessages,
    sending,
    typing,
    openConversation,
    startConversation,
    sendMessage,
    toggleReaction,
    deleteConversation,
    notifyTyping,
    loadConversations,
  } = useChat();

  const [text, setText] = useState('');
  const [showList, setShowList] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');
  const [customers, setCustomers] = useState([]);
  const [searching, setSearching] = useState(false);
  const [pickerId, setPickerId] = useState(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const activeConv = useMemo(
    () => conversations.find((c) => c._id === activeId) || null,
    [conversations, activeId]
  );
  const otherId = activeConv?.other?._id ? String(activeConv.other._id) : '';

  // Khách hàng: nếu chỉ có đúng 1 hội thoại thì tự động mở
  useEffect(() => {
    if (isAdmin || activeId || conversations.length !== 1) return;
    openConversation(conversations[0]._id);
  }, [isAdmin, conversations, activeId, openConversation]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeId]);

  // Admin: tìm khách hàng để bắt đầu hội thoại mới
  useEffect(() => {
    if (!isAdmin || !showNewChat) return undefined;
    const timer = setTimeout(() => {
      setSearching(true);
      api
        .get('/users', {
          params: { page: 1, limit: 10, ...(customerQuery.trim() ? { search: customerQuery.trim() } : {}) },
        })
        .then(({ data }) => setCustomers(data.items || []))
        .catch(() => setCustomers([]))
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [isAdmin, showNewChat, customerQuery]);

  const isMine = (msg) => String(msg.sender?._id || msg.sender) === String(user?._id);

  const seenByOther = (msg) =>
    Boolean(otherId) && (msg.readBy || []).some((id) => String(id) === otherId);

  const groupedReactions = (msg) => {
    const map = new Map();
    (msg.reactions || []).forEach((r) => {
      const entry = map.get(r.emoji) || { emoji: r.emoji, count: 0, mine: false };
      entry.count += 1;
      if (String(r.user) === String(user?._id)) entry.mine = true;
      map.set(r.emoji, entry);
    });
    return Array.from(map.values());
  };

  const handleChange = (e) => {
    setText(e.target.value);
    notifyTyping();
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setText('');
    const ok = await sendMessage(value);
    if (!ok) setText(value);
  };

  const chooseConversation = (id) => {
    openConversation(id);
    setShowList(false);
  };

  const chooseCustomer = (id) => {
    setShowNewChat(false);
    setCustomerQuery('');
    setShowList(false);
    startConversation(id);
  };

  const handleDeleteConversation = async () => {
    if (!activeId) return;
    setDeleting(true);
    await deleteConversation(activeId);
    setDeleting(false);
    setConfirmDeleteOpen(false);
    setShowList(true);
  };

  const dialogNode = (
    <ConfirmDialog
      open={confirmDeleteOpen}
      onClose={() => {
        if (!deleting) setConfirmDeleteOpen(false);
      }}
      onConfirm={handleDeleteConversation}
      title="Xoá toàn bộ đoạn chat"
      message="Toàn bộ tin nhắn trong cuộc trò chuyện này sẽ bị xoá vĩnh viễn và không thể khôi phục. Bạn có chắc chắn?"
      confirmText="Xoá toàn bộ"
      loading={deleting}
      tone="danger"
    />
  );

  const canShowList = isAdmin || conversations.length > 1;
  const twoColumn = embedded && canShowList;

  const listNode = (
    <aside
      className={
        twoColumn
          ? 'flex w-64 shrink-0 flex-col border-r border-[var(--border-subtle)]'
          : 'flex h-full w-full flex-col'
      }
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-2.5">
        <span className="text-sm font-bold text-[var(--text-primary)]">Hội thoại</span>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowNewChat((v) => !v)}
            title="Tạo hội thoại mới"
            className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      {isAdmin && showNewChat && (
        <div className="space-y-1.5 border-b border-[var(--border-subtle)] p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={customerQuery}
              onChange={(e) => setCustomerQuery(e.target.value)}
              placeholder="Tìm khách hàng..."
              className="input-field py-1.5 pl-8 text-xs"
            />
          </div>
          <div className="max-h-40 space-y-1 overflow-y-auto">
            {searching ? (
              <p className="py-2 text-center text-xs text-[var(--text-muted)]">Đang tìm...</p>
            ) : customers.length === 0 ? (
              <p className="py-2 text-center text-xs text-[var(--text-muted)]">Không có khách hàng</p>
            ) : (
              customers.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => chooseCustomer(c._id)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-[var(--bg-muted)]"
                >
                  <Avatar user={c} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">{c.name}</span>
                    <span className="block truncate text-[10px] text-[var(--text-muted)]">{c.email}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {loadingConversations ? (
          <p className="py-6 text-center text-xs text-[var(--text-muted)]">Đang tải...</p>
        ) : conversations.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
            {isAdmin ? 'Chưa có hội thoại. Bấm dấu + để nhắn cho khách hàng.' : 'Chưa có hội thoại nào.'}
          </p>
        ) : (
          conversations.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => chooseConversation(c._id)}
              className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left transition ${
                activeId === c._id ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-muted)]'
              }`}
            >
              <Avatar user={c.other} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {c.other?.name || 'Hội thoại'}
                  </span>
                  {c.unread > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white dark:text-slate-950">
                      {c.unread}
                    </span>
                  )}
                </span>
                <span className="block truncate text-[11px] text-[var(--text-muted)]">
                  {c.lastMessage || 'Chưa có tin nhắn'}
                </span>
              </span>
            </button>
          ))
        )}
      </div>
    </aside>
  );

  const threadNode = (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3 py-2.5">
        {canShowList && !twoColumn && (
          <button
            type="button"
            onClick={() => setShowList(true)}
            title="Danh sách hội thoại"
            className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-muted)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
        {activeConv?.other && <Avatar user={activeConv.other} />}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
            {activeConv?.other?.name || 'Hỗ trợ NAVA LED'}
          </div>
          <div className="truncate text-[11px] text-[var(--text-muted)]">
            {typing[activeId]
              ? 'đang nhập...'
              : activeConv?.other?.role === 'admin'
                ? 'Hỗ trợ khách hàng'
                : activeConv?.other?.email || ''}
          </div>
        </div>
        {activeId && (
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            title="Xoá toàn bộ đoạn chat"
            className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </header>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto bg-[var(--bg-page)]/40 px-3 py-3">
        {!activeId ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-8 text-center">
            <p className="max-w-xs text-xs text-[var(--text-muted)]">
              {isAdmin
                ? 'Chọn một hội thoại ở danh sách bên trái hoặc tạo hội thoại mới.'
                : 'Cần hỗ trợ? Nhắn tin cho đội ngũ NAVA LED ngay.'}
            </p>
            {!isAdmin && (
              <button
                type="button"
                onClick={() => startConversation()}
                className="btn-primary rounded-xl px-4 py-2 text-sm font-semibold"
              >
                Bắt đầu trò chuyện
              </button>
            )}
          </div>
        ) : loadingMessages ? (
          <Spinner label="Đang tải tin nhắn..." />
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--text-muted)]">
            Chưa có tin nhắn nào. Hãy gửi lời chào 👋
          </p>
        ) : (
          messages.map((msg) => {
            const mine = isMine(msg);
            const reactions = groupedReactions(msg);
            return (
              <div key={msg._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[85%]">
                  <div
                    className={`rounded-2xl px-3 py-2 text-sm ${
                      mine
                        ? 'bg-[var(--accent)] text-white dark:text-slate-950'
                        : 'surface text-[var(--text-primary)]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                    <div
                      className={`mt-1 flex items-center gap-1.5 text-[10px] ${
                        mine ? 'text-white/80 dark:text-slate-900/70' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <span>{timeOf(msg.createdAt)}</span>
                      {mine && <span>· {seenByOther(msg) ? 'Đã xem' : 'Đã gửi'}</span>}
                      <button
                        type="button"
                        title="Thả cảm xúc"
                        onClick={() => setPickerId(pickerId === msg._id ? null : msg._id)}
                        className="ml-auto rounded-full px-1 leading-none opacity-70 transition hover:opacity-100"
                      >
                        😊
                      </button>
                    </div>
                  </div>
                  <ReactionArea
                    messageId={msg._id}
                    mine={mine}
                    reactions={reactions}
                    pickerOpen={pickerId === msg._id}
                    onPick={(emoji) => {
                      toggleReaction(msg._id, emoji);
                      setPickerId(null);
                    }}
                    onToggle={toggleReaction}
                  />
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-2.5">
        <input
          value={text}
          onChange={handleChange}
          placeholder={activeId ? 'Nhập tin nhắn...' : 'Chọn một hội thoại để nhắn tin'}
          disabled={!activeId}
          className="input-field"
        />
        <button
          type="submit"
          disabled={!activeId || sending || !text.trim()}
          className="btn-primary inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
          title="Gửi"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );

  if (twoColumn) {
    return (
      <div className="flex h-full min-h-0">
        {listNode}
        {threadNode}
        {dialogNode}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      {canShowList && showList ? listNode : threadNode}
      {dialogNode}
    </div>
  );
}