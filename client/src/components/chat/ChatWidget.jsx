import { MessageCircle, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useChat } from '../../contexts/ChatContext';
import { ChatPanel } from './ChatPanel';

export function ChatWidget() {
  const { user } = useAuth();
  const { isOpen, openChat, closeChat, unreadTotal } = useChat();

  if (!user) return null;

  return (
    <>
      {isOpen && (
        <div className="fixed bottom-20 right-3 z-50 flex h-[min(72vh,560px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl sm:right-5 no-print">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 px-3 py-2">
            <span className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
              Tin nhắn hỗ trợ
            </span>
            <button
              type="button"
              onClick={closeChat}
              title="Đóng"
              className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <ChatPanel />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => (isOpen ? closeChat() : openChat())}
        title="Tin nhắn hỗ trợ"
        className="btn-primary fixed bottom-5 right-3 z-50 flex h-12 w-12 items-center justify-center rounded-full shadow-lg sm:right-5 no-print"
      >
        {isOpen ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        {!isOpen && unreadTotal > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadTotal > 99 ? '99+' : unreadTotal}
          </span>
        )}
      </button>
    </>
  );
}