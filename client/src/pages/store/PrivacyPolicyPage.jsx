import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-[var(--text-primary)]">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">{children}</div>
    </section>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <div className="surface rounded-3xl p-5 sm:p-10">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">Chính sách bảo mật</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Cập nhật lần cuối: 26/12/2026 · Áp dụng cho website NAVA LED
            </p>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-[var(--text-secondary)]">
          NAVA LED tôn trọng quyền riêng tư của bạn. Chính sách này giải thích chúng tôi thu thập những thông tin gì,
          sử dụng như thế nào, chia sẻ với ai và bạn có những quyền gì đối với dữ liệu cá nhân của mình.
        </p>

        <Section title="1. Thông tin chúng tôi thu thập">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Thông tin tài khoản:</strong> họ tên, email, số điện thoại, ảnh đại diện (nếu có), mật khẩu (lưu dưới dạng mã hóa).</li>
            <li><strong>Thông tin đơn hàng:</strong> sản phẩm đã chọn, địa chỉ giao hàng, lịch sử đơn hàng, phương thức thanh toán.</li>
            <li><strong>Thông tin kỹ thuật:</strong> địa chỉ IP, loại trình duyệt/thiết bị, thời gian truy cập, cookie và dữ liệu phiên đăng nhập.</li>
            <li><strong>Nội dung bạn gửi:</strong> đánh giá sản phẩm, tin nhắn hỗ trợ, thông tin bạn tự nguyện cung cấp.</li>
          </ul>
        </Section>

        <Section title="2. Mục đích sử dụng thông tin">
          <ul className="list-disc space-y-1 pl-5">
            <li>Xử lý đơn hàng, giao hàng và hỗ trợ bảo hành, đổi trả.</li>
            <li>Xác thực tài khoản, bảo vệ tài khoản và phòng chống gian lận.</li>
            <li>Liên hệ, thông báo về đơn hàng hoặc phản hồi yêu cầu của bạn.</li>
            <li>Cải thiện chất lượng sản phẩm và trải nghiệm trên website (thống kê tổng hợp, không định danh cá nhân).</li>
          </ul>
        </Section>

        <Section title="3. Cookies và công nghệ tương tự">
          <p>
            Website sử dụng cookie cần thiết để duy trì phiên đăng nhập và ghi nhớ giỏ hàng của bạn. Bạn có thể tắt
            cookie trong trình duyệt, tuy nhiên một số chức năng (đăng nhập, giỏ hàng) có thể không hoạt động đầy đủ.
          </p>
        </Section>

        <Section title="4. Chia sẻ thông tin với bên thứ ba">
          <p>NAVA LED không bán dữ liệu cá nhân của bạn. Chúng tôi chỉ chia sẻ thông tin trong phạm vi cần thiết:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Đơn vị vận chuyển: để giao hàng đến địa chỉ của bạn.</li>
            <li>Nhà cung cấp hạ tầng (lưu trữ, lưu ảnh, gửi email): chỉ xử lý dữ liệu theo hướng dẫn của chúng tôi.</li>
            <li>Cơ quan có thẩm quyền: khi pháp luật yêu cầu.</li>
          </ul>
        </Section>

        <Section title="5. Lưu trữ và bảo mật dữ liệu">
          <p>
            Dữ liệu được lưu trữ trên hạ tầng đám mây có kiểm soát truy cập. Mật khẩu được băm (bcrypt) và không thể
            đọc ngược; phiên đăng nhập dùng token có thời hạn và cookie HTTP-only. Chúng tôi áp dụng các biện pháp kỹ
            thuật hợp lý để bảo vệ dữ liệu, nhưng không có phương thức truyền tải nào an toàn tuyệt đối 100%.
          </p>
        </Section>

        <Section title="6. Thời gian lưu trữ">
          <ul className="list-disc space-y-1 pl-5">
            <li>Thông tin tài khoản: lưu trong suốt thời gian bạn sử dụng dịch vụ, cho tới khi bạn yêu cầu xóa.</li>
            <li>Thông tin đơn hàng: lưu theo thời hạn kế toán và nghĩa vụ pháp lý hiện hành.</li>
            <li>Dữ liệu kỹ thuật/log: lưu tối đa 90 ngày cho mục đích vận hành và bảo mật.</li>
          </ul>
        </Section>

        <Section title="7. Quyền của bạn">
          <ul className="list-disc space-y-1 pl-5">
            <li>Truy cập và xem lại thông tin cá nhân trong trang <Link to="/account/profile" className="font-semibold text-[var(--accent)] hover:underline">Tài khoản</Link>.</li>
            <li>Cập nhật hoặc chỉnh sửa thông tin cá nhân bất kỳ lúc nào.</li>
            <li>Yêu cầu xóa tài khoản và dữ liệu liên quan (trừ dữ liệu phải lưu theo quy định pháp luật).</li>
            <li>Rút lại sự đồng ý hoặc phản đối việc xử lý dữ liệu cho mục đích tiếp thị.</li>
          </ul>
        </Section>

        <Section title="8. Dữ liệu trẻ em">
          <p>
            Dịch vụ không hướng tới trẻ em dưới 13 tuổi. Chúng tôi không cố ý thu thập thông tin cá nhân của trẻ em;
            nếu phát hiện, chúng tôi sẽ xóa dữ liệu đó khỏi hệ thống.
          </p>
        </Section>

        <Section title="9. Thay đổi chính sách">
          <p>
            Chính sách này có thể được cập nhật để phù hợp với pháp luật và hoạt động kinh doanh. Phiên bản mới sẽ được
            đăng trên trang này kèm ngày cập nhật.
          </p>
        </Section>

        <Section title="10. Liên hệ">
          <p>
            Để thực hiện các quyền của bạn hoặc có câu hỏi về bảo mật, vui lòng liên hệ NAVA LED qua thông tin ở chân
            trang hoặc xem thêm{' '}
            <Link to="/dieu-khoan-su-dung" className="font-semibold text-[var(--accent)] hover:underline">
              Điều khoản sử dụng
            </Link>
            .
          </p>
        </Section>

        <div className="mt-10 border-t border-[var(--border-subtle)] pt-6">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Quay lại trang đăng ký
          </Link>
        </div>
      </div>
    </div>
  );
}

