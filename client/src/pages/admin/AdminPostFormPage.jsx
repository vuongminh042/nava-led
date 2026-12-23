import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { ImageUploader } from '../../components/product/ImageUploader';
import { Spinner } from '../../components/ui/Common';

export function AdminPostFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    excerpt: '',
    content: '',
    coverImage: { url: '', publicId: '' },
    images: [],
    tagsText: '',
    isPublished: true,
    isFeatured: false,
  });

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/posts/admin/${id}`)
      .then(({ data }) => {
        const p = data.post;
        setForm({
          title: p.title,
          excerpt: p.excerpt || '',
          content: p.content || '',
          coverImage: p.coverImage?.url ? p.coverImage : { url: '', publicId: '' },
          images: p.images || [],
          tagsText: (p.tags || []).join(', '),
          isPublished: Boolean(p.isPublished),
          isFeatured: Boolean(p.isFeatured),
        });
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        excerpt: form.excerpt,
        content: form.content,
        coverImage: form.coverImage?.url ? form.coverImage : null,
        images: form.images,
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
      };
      if (isEdit) {
        await api.put(`/posts/${id}`, payload);
        toast.success('Đã cập nhật bài viết');
      } else {
        await api.post('/posts', payload);
        toast.success('Đã tạo bài viết mới');
      }
      navigate('/admin/posts');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link to="/admin/posts" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)]">
        <ArrowLeft className="h-4 w-4" /> Quay lại danh sách bài viết
      </Link>

      <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
        {isEdit ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="surface space-y-4 rounded-2xl p-6">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Nội dung bài viết</h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tiêu đề *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              placeholder="vd: 5 xu hướng đèn LED trang trí 2026"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mô tả ngắn</label>
            <input
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              className="input-field"
              placeholder="Tóm tắt ngắn hiển thị trên danh sách bài viết"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Nội dung</label>
            <textarea
              rows={10}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="input-field"
              placeholder="Nội dung bài viết (xuống dòng sẽ được giữ nguyên khi hiển thị)"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Thẻ (tags), cách nhau dấu phẩy</label>
            <input
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              className="input-field"
              placeholder="vd: xu hướng, đèn LED, nội thất"
            />
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="accent-amber-600"
              />
              Đăng bài viết
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="accent-amber-600"
              />
              Bài viết nổi bật
            </label>
          </div>
        </div>

        {/* Cover image - single */}
        <div className="surface space-y-3 rounded-2xl p-6">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Ảnh bìa bài viết</h2>
          <p className="text-xs text-[var(--text-muted)]">Ảnh đại diện hiển thị ở danh sách bài viết (1 ảnh)</p>
          <ImageUploader
            images={form.coverImage || { url: '', publicId: '' }}
            onChange={(coverImage) => setForm({ ...form, coverImage })}
            folder="posts"
            multiple={false}
            label="Tải ảnh bìa lên"
          />
        </div>

        {/* Gallery images - multiple allowed */}
        <div className="surface space-y-3 rounded-2xl p-6">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Bộ sưu tập ảnh bài viết</h2>
          <p className="text-xs text-[var(--text-muted)]">Có thể tải lên 1 hoặc nhiều ảnh (tối đa 10 ảnh mỗi lần)</p>
          <ImageUploader
            images={form.images}
            onChange={(images) => setForm({ ...form, images })}
            folder="posts"
            multiple
            label="Tải ảnh bài viết lên"
          />
        </div>

        <div className="flex justify-end gap-3">
          <Link to="/admin/posts" className="btn-secondary rounded-xl px-5 py-2.5 text-sm font-medium">
            Hủy
          </Link>
          <button type="submit" disabled={saving} className="btn-primary rounded-xl px-6 py-2.5 text-sm font-semibold">
            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo bài viết'}
          </button>
        </div>
      </form>
    </div>
  );
}
