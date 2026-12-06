import { useMemo, useState } from 'react';
import { Store } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { shopService } from '../../lib/services.js';
import { cn, debounce } from '../../lib/utils.js';
import { Card, SearchInput, Pagination, SkeletonCard, EmptyState, ErrorState, Button } from '../../components/ui/index.jsx';
import { ShopCard, PageHeader } from '../../components/common/index.jsx';

const Shops = () => {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(12);

  const debouncedSetQ = useMemo(
    () => debounce((v) => {
      setQ(v);
      setPage(1);
    }, 400),
    []
  );

  const { data: catRes } = useFetch(() => shopService.categories(), []);
  const categories = catRes?.data || [];

  const { data, loading, error, refresh } = useFetch(
    () => shopService.list({ page, limit, q: q.trim() || undefined, category: category || undefined }),
    [page, q, category]
  );

  const shops = data?.data || [];
  const pagination = data?.pagination;

  const onSearch = (v) => {
    setSearch(v);
    debouncedSetQ(v);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Malls & Shops" subtitle="Discover stores across the mall" icon={Store} />

      <Card className="space-y-4 p-5">
        <SearchInput value={search} onChange={onSearch} placeholder="Search shops by name…" />
        {categories.length ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { setCategory(''); setPage(1); }}
              className={cn('rounded-full px-3.5 py-1.5 text-xs font-semibold transition', !category ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => { setCategory(c); setPage(1); }}
                className={cn('rounded-full px-3.5 py-1.5 text-xs font-semibold transition', category === c ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}
              >
                {c}
              </button>
            ))}
          </div>
        ) : null}
      </Card>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !shops.length ? (
        <EmptyState
          icon={Store}
          title="No shops found"
          description="Try a different search or category."
          action={<Button variant="secondary" size="sm" onClick={() => { setSearch(''); setQ(''); setCategory(''); }}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shops.map((s) => <ShopCard key={s._id || s.id} shop={s} />)}
        </div>
      )}

      <Pagination page={pagination?.page || 1} pages={pagination?.pages || 1} onChange={setPage} />
    </div>
  );
};

export default Shops;
