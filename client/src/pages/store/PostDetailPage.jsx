import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Calendar, User } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { Breadcrumbs, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function PostDetailPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPost = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    api
      .get(`/posts/slug/${slug}`)
      .then(({ data }) => setPost(data.post))
      .catch(() => {
        if (!silent) setPost(null);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    loadPost();
  }, [loadPost]);

  // Realtime: refresh post content when edited by admin
  useRealtime(['posts'], () => loadPost(true));

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Spinner />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Không tìm thấy bài viết</h1>
        <Link to="/posts" className="btn-primary mt-4 inline-flex rounded-xl px-5 py-2 text-sm font-semibold">
          Xem tất cả bài viết
        </Link>
      </div>
    );
  }

  const gallery = (post.images || []).filter((img) => img?.url);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link to="/posts" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)]">
        <ArrowLeft className="h-4 w-4" /> Tất cả bài viết
      </Link>
      <Breadcrumbs items={[{ label: 'Bài viết', to: '/posts' }, { label: post.title }]} />

      <article className="surface mt-4 overflow-hidden rounded-3xl">
        {post.coverImage?.url && (
          <div className="aspect-[16/8] w-full overflow-hidden bg-[var(--bg-muted)]">
            <img src={post.coverImage.url} alt={post.title} className="h-full w-full object-cover" />
          </div>
        )}
        <div className="p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">{post.title}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {formatDate(post.createdAt)}</span>
            {post.author?.name && <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" /> {post.author.name}</span>}
            <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {post.views || 0} lượt xem</span>
          </div>

          {post.excerpt && (
            <p className="mt-4 border-l-4 border-[var(--accent)]/50 pl-3 text-base font-medium italic text-[var(--text-secondary)]">
              {post.excerpt}
            </p>
          )}

          <div className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-[var(--text-secondary)]">
            {post.content}
          </div>

          {gallery.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">Hình ảnh bài viết</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {gallery.map((img, idx) => (
                  <a
                    key={idx}
                    href={img.url}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]"
                  >
                    <img src={img.url} alt={img.alt || ''} loading="lazy" className="h-full w-full object-cover transition hover:scale-105" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {post.tags?.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-[var(--bg-muted)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
