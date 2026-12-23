import { useRef, useState } from 'react';
import { UploadCloud, Trash2, Loader2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { useSettings } from '../../contexts/SettingsContext';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 10;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|gif|avif)$/i;

export function ImageUploader({
  images = [],
  onChange,
  folder = 'products',
  multiple = true,
  label = 'Tải hình ảnh lên',
  previewFit = 'cover',
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const { cloudinaryReady } = useSettings();

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const resetInput = () => {
      if (inputRef.current) inputRef.current.value = '';
    };
    if (files.length > (multiple ? MAX_FILES : 1)) {
      toast.error(`Mỗi lần chỉ tải tối đa ${MAX_FILES} ảnh.`);
      resetInput();
      return;
    }
    const invalidType = files.find(
      (file) => !ALLOWED_TYPES.has(file.type) && !(file.type === '' && ALLOWED_EXTENSIONS.test(file.name))
    );
    if (invalidType) {
      toast.error('Chỉ chấp nhận ảnh JPG, PNG, WEBP, GIF hoặc AVIF.');
      resetInput();
      return;
    }
    if (files.some((file) => file.size === 0 || file.size > MAX_FILE_SIZE)) {
      toast.error('Ảnh phải có dung lượng lớn hơn 0 và không vượt quá 5MB.');
      resetInput();
      return;
    }

    setUploading(true);
    try {
      if (multiple) {
        const formData = new FormData();
        files.forEach((f) => formData.append('images', f));
        const { data } = await api.post(`/uploads/images?folder=${folder}`, formData);
        if (!Array.isArray(data.images) || data.images.length !== files.length) {
          throw new Error('Máy chủ không trả đủ kết quả tải hình ảnh lên.');
        }
        const added = data.images.map((img) => ({
          url: img.url,
          publicId: img.publicId,
          alt: '',
        }));
        onChange([...images, ...added]);
        toast.success(`Đã tải lên ${added.length} hình ảnh lên`);
      } else {
        const formData = new FormData();
        formData.append('image', files[0]);
        const { data } = await api.post(`/uploads/image?folder=${folder}`, formData);
        if (!data.image?.url || !data.image?.publicId) {
          throw new Error('Máy chủ không trả về thông tin ảnh sau khi tải lên.');
        }
        onChange({ url: data.image.url, publicId: data.image.publicId });
        toast.success('Đã tải hình ảnh lên thành công');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      resetInput();
    }
  };

  const removeAt = async (idx) => {
    const target = images[idx];
    try {
      if (target?.publicId) {
        await api.delete('/uploads', { data: { publicId: target.publicId } });
      }
      onChange(images.filter((_, i) => i !== idx));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const removeSingle = async () => {
    try {
      if (images.publicId) {
        await api.delete('/uploads', { data: { publicId: images.publicId } });
      }
      onChange({ url: '', publicId: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-3">
      {!cloudinaryReady && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Chưa cấu hình Cloudinary:</strong> hãy điền <code>CLOUDINARY_CLOUD_NAME</code>,{' '}
            <code>CLOUDINARY_API_KEY</code>, <code>CLOUDINARY_API_SECRET</code> vào{' '}
            <code>server/.env</code> để tải hình ảnh trực tiếp lên.
          </div>
        </div>
      )}

      <div
        onClick={() => !uploading && inputRef.current?.click()}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-muted)]/50 px-4 py-6 text-center transition hover:border-[var(--accent)]"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif,.avif,image/jpeg,image/png,image/webp,image/gif,image/avif"
          multiple={multiple}
          onChange={handleFiles}
          className="hidden"
        />
        {uploading ? (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
            <span className="mt-2 text-sm text-[var(--text-muted)]">Đang tải hình ảnh lên</span>
          </>
        ) : (
          <>
            <UploadCloud className="h-7 w-7 text-[var(--accent)]" />
            <span className="mt-2 text-sm font-medium text-[var(--text-primary)]">{label}</span>
            <span className="mt-0.5 text-xs text-[var(--text-muted)]">
              JPG, PNG, WEBP, GIF hoặc AVIF · tối đa 5MB mỗi ảnh{multiple ? ' · tối đa 10 ảnh/lần' : ''}
            </span>
          </>
        )}
      </div>

      {multiple && images.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className="group relative aspect-square overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]"
            >
              <img src={img.url} alt="" className="h-full w-full object-cover" />
              {idx === 0 && (
                <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Ảnh chính
                </span>
              )}
              <button
                type="button"
                disabled={uploading}
                onClick={() => removeAt(idx)}
                className="absolute right-1.5 top-1.5 rounded-lg bg-rose-600 p-1 text-white opacity-90 transition hover:bg-rose-700 disabled:opacity-50"
                title="Xóa ảnh"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!multiple && images?.url && (
        <div className="relative inline-block overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]">
          <img src={images.url} alt="" className={`h-28 w-28 ${previewFit === 'contain' ? 'object-contain' : 'object-cover'}`} />
          <button
            type="button"
            disabled={uploading}
            onClick={removeSingle}
            className="absolute right-1.5 top-1.5 rounded-lg bg-rose-600 p-1 text-white hover:bg-rose-700 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
