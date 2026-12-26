import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';

function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-[var(--text-primary)]">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">{children}</div>
    </section>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <div className="surface rounded-3xl p-5 sm:p-10">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <FileText className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">Điều khoản sử dụng</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Cập nhật lần cuối: 26/12/2026 · Áp dụng cho website NAVA LED
            </p>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-[var(--text-secondary)]">
          Chào mừng bạn đến với <strong>NAVA LED</strong>. Khi truy cập, đăng ký tài khoản hoặc mua sắm trên website,
          bạn đồng ý bị ràng buộc bởi các điều khoản dưới đây. Vui lòng đọc kỹ trước khi sử dụng dịch vụ.
        </p>

        <Section title="1. Định nghĩa">
          <p>
            <strong>NAVA LED</strong> là cửa hàng trực tuyến chuyên cung cấp các sản phẩm đèn LED chiếu sáng (đèn âm trần,
            đèn rọi ray, đèn thả trang trí, đèn panel & tuýp LED, đèn ngoài trời...) và các dịch vụ tư vấn, lắp đặt đi kèm.
          </p>
          <p>
            <strong>“Người dùng”</strong> là cá nhân/tổ chức truy cập hoặc tạo tài khoản trên website.{' '}
            <strong>“Khách hàng”</strong> là người dùng thực hiện đặt hàng hoặc giao dịch.
          </p>
        </Section>

        <Section title="2. Tài khoản người dùng">
          <p>Để đặt hàng và theo dõi đơn hàng, bạn cần tạo tài khoản với thông tin chính xác, đầy đủ.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Bạn chịu trách nhiệm bảo mật mật khẩu và mọi hoạt động phát sinh từ tài khoản của mình.</li>
            <li>Vui lòng thông báo ngay cho NAVA LED nếu phát hiện truy cập trái phép.</li>
            <li>NAVA LED có quyền tạm khóa hoặc khóa tài khoản vi phạm điều khoản.</li>
          </ul>
        </Section>

        <Section title="3. Giá cả và thanh toán">
          <p>
            Giá sản phẩm hiển thị bằng đồng Việt Nam (VND), đã bao gồm các khoản thuế theo quy định (nếu có) và có thể
            thay đổi mà không cần báo trước. NAVA LED sẽ xác nhận lại đơn hàng và tổng số tiền phải thanh toán trước khi
            giao hàng. Các phương thức thanh toán được hỗ trợ bao gồm: thanh toán khi nhận hàng (COD) và chuyển khoản ngân hàng.
          </p>
        </Section>

        <Section title="4. Đặt hàng, giao hàng và lắp đặt">
          <ul className="list-disc space-y-1 pl-5">
            <li>Đơn hàng được xác nhận sau khi NAVA LED nhận được yêu cầu và liên hệ xác nhận với khách hàng.</li>
            <li>Thời gian giao hàng phụ thuộc địa chỉ và tình trạng kho; thời gian dự kiến được thông báo khi xác nhận đơn.</li>
            <li>Khách hàng kiểm tra hàng hóa khi nhận; nếu sản phẩm sai, thiếu hoặc hư hỏng vận chuyển, hãy báo ngay để được hỗ trợ.</li>
            <li>Dịch vụ tư vấn/lắp đặt (nếu có) được thực hiện theo thỏa thuận riêng giữa hai bên.</li>
          </ul>
        </Section>

        <Section title="5. Đổi trả và bảo hành">
          <p>
            Chính sách đổi trả, hoàn tiền được thực hiện theo quy định bán hàng hiện hành của NAVA LED. Sản phẩm được
            bảo hành theo tiêu chuẩn của nhà sản xuất và thời hạn công bố trên trang sản phẩm. Sản phẩm hư hỏng do sử
            dụng sai cách, tự ý thay đổi hoặc tác động từ môi trường bất thường sẽ không được bảo hành.
          </p>
        </Section>

        <Section title="6. Quyền sở hữu trí tuệ">
          <p>
            Toàn bộ nội dung trên website (hình ảnh, văn bản, thiết kế, mã nguồn, logo...) thuộc quyền sở hữu của
            NAVA LED hoặc được cấp phép sử dụng. Bạn không được sao chép, sửa đổi hoặc sử dụng cho mục đích thương mại
            nếu chưa có sự đồng ý bằng văn bản.
          </p>
        </Section>

        <Section title="7. Hành vi bị cấm">
          <ul className="list-disc space-y-1 pl-5">
            <li>Đăng tải thông tin sai lệch, xâm phạm, quấy rối hoặc vi phạm pháp luật.</li>
            <li>Can thiệp, tấn công hoặc gây ảnh hưởng đến hoạt động của website.</li>
            <li>Đặt hàng ảo, lạm dụng mã giảm giá để trục lợi.</li>
          </ul>
        </Section>

        <Section title="8. Giới hạn trách nhiệm">
          <p>
            NAVA LED nỗ lực đảm bảo thông tin sản phẩm chính xác và website hoạt động ổn định, nhưng không chịu trách
            nhiệm đối với các thiệt hại gián tiếp phát sinh từ việc sử dụng website hoặc từ các yếu tố ngoài tầm kiểm
            soát (thiên tai, mất kết nối internet, lỗi của bên thứ ba...).
          </p>
        </Section>

        <Section title="9. Thay đổi điều khoản">
          <p>
            NAVA LED có thể cập nhật Điều khoản sử dụng bất kỳ lúc nào và sẽ thông báo trên website. Việc bạn tiếp tục
            sử dụng dịch vụ sau khi cập nhật đồng nghĩa bạn chấp nhận các thay đổi đó.
          </p>
        </Section>

        <Section title="10. Liên hệ">
          <p>
            Mọi thắc mắc về Điều khoản sử dụng, vui lòng liên hệ NAVA LED qua thông tin ở chân trang hoặc xem thêm{' '}
            <Link to="/chinh-sach-bao-mat" className="font-semibold text-[var(--accent)] hover:underline">
              Chính sách bảo mật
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

