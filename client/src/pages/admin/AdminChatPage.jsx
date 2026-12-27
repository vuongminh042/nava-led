import { ChatPanel } from '../../components/chat/ChatPanel';

export function AdminChatPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Hộp thư hỗ trợ</h1>
      </div>

      <div className="surface h-[72vh] min-h-[420px] overflow-hidden rounded-2xl">
        <ChatPanel embedded />
      </div>
    </div>
  );
}