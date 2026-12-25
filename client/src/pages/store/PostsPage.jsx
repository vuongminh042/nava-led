import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Newspaper, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { Breadcrumbs, EmptyState, Pagination, Spinner } from '../../components/ui/Common';
import { HorizontalSlider } from '../../components/ui/HorizontalSlider';
import { useRealtime } from '../../hooks/useRealtime';

export function PostsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const loadPosts = useCallback(() => {
    setLoading(true);
    api
      .get('/posts', { params: { page, limit: 9, ...(search ? { search } : {}) } })
      .then(({ data }) => {
        setPosts(data.items || []);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  // Realtime: refresh blog list when posts change
  useRealtime(['posts'], loadPosts);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Bài viết' }]} />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">Bài viết & Tin tức</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Kiến thức chiếu sáng LED, xu hướng nội thất và mẹo tối ưu không gian</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="relative w-full max-w-sm"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm bài viết..."
            className="input-field pl-9"
          />
        </form>
      </div>

      {loading ? (
        <Spinner />
      ) : posts.length === 0 ? (
        <EmptyState icon={Newspaper} title="Chưa có bài viết nào" description="Hãy quay lại sau nhé." />
      ) : (
        <>
          <HorizontalSlider
            subtitle="Vuốt ngang hoặc bấm mũi tên để xem bài viết"
            itemClassName="w-[78%] shrink-0 snap-start"
            desktopGridClassName="md:grid-cols-2 lg:grid-cols-3"
            gapClassName="gap-4 sm:gap-5"
            alwaysShowArrows
          >
            {posts.map((post) => (
              <Link
                key={post._id}
                to={`/posts/${post.slug}`}
                className="surface group flex h-full flex-col overflow-hidden rounded-2xl transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50 hover:shadow-lg"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[var(--bg-muted)]">
                  {post.coverImage?.url ? (
                    <img
                      src={post.coverImage.url}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                      <Newspaper className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="text-xs text-[var(--text-muted)]">
                    {formatDate(post.createdAt)} {post.views ? `· ${post.views} lượt xem` : ''}
                  </div>
                  <h2 className="mt-1 line-clamp-2 text-base font-bold text-[var(--text-primary)] transition group-hover:text-[var(--accent)]">
                    {post.title}
                  </h2>
                  {post.excerpt && (
                    <p className="mt-2 line-clamp-3 text-sm text-[var(--text-secondary)]">{post.excerpt}</p>
                  )}
                </div>
              </Link>
            ))}
          </HorizontalSlider>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
