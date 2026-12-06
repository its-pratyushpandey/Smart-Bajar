import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Compass, SlidersHorizontal, RotateCcw, Scale, X } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { productService } from '../../lib/services.js';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { debounce, formatNumber } from '../../lib/utils.js';
import { Button, Input, Select, SearchInput, Switch, Pagination, SkeletonCard, EmptyState, ErrorState, Card } from '../../components/ui/index.jsx';
import { ProductCard, PageHeader } from '../../components/common/index.jsx';

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Newest first' },
  { value: '-createdAt', label: 'Oldest first' },
  { value: 'price', label: 'Price: Low to High' },
  { value: '-price', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'soldCount', label: 'Best selling' },
  { value: 'name', label: 'Name: A to Z' },
];

const FORM_DEFAULTS = {
  category: '',
  brand: '',
  type: '',
  color: '',
  size: '',
  minPrice: '',
  maxPrice: '',
  minRating: '',
};

const EXTRA_FILTER_KEYS = ['type', 'color', 'size', 'minPrice', 'maxPrice', 'minRating'];

const Catalog = () => {
  const toast = useToast();
  const { addItem } = useCart();
  const [params, setParams] = useSearchParams();
  const qParam = params.get('q') || '';

  const [search, setSearch] = useState(qParam);
  const [q, setQ] = useState(qParam);
  const [form, setForm] = useState(FORM_DEFAULTS);
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('createdAt');
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [showFilters, setShowFilters] = useState(false);
  const [compareIds, setCompareIds] = useState([]);

  useEffect(() => {
    setSearch(qParam);
    setQ(qParam);
    setPage(1);
  }, [qParam]);

  const debouncedSetQ = useMemo(
    () =>
      debounce((v) => {
        setQ(v);
        setPage(1);
      }, 400),
    []
  );

  const { data: filtersRes } = useFetch(() => productService.filters(), []);
  const filters = filtersRes?.data;

  const listParams = useMemo(() => {
    const p = { page, limit, sort };
    if (q.trim()) p.q = q.trim();
    Object.entries(form).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) p[key] = value;
    });
    if (inStock) p.inStock = true;
    return p;
  }, [q, form, inStock, sort, page, limit]);

  const { data, loading, error, refresh } = useFetch(() => productService.list(listParams), [listParams]);

  const products = data?.data || [];
  const pagination = data?.pagination;

  const extraActiveCount = useMemo(
    () => EXTRA_FILTER_KEYS.filter((k) => Boolean(form[k])).length + (inStock ? 1 : 0),
    [form, inStock]
  );

  const hasAnyFilter = Boolean(q.trim() || form.category || form.brand || extraActiveCount > 0 || sort !== 'createdAt');

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const onSearch = (value) => {
    setSearch(value);
    debouncedSetQ(value);
  };

  const reset = () => {
    setForm(FORM_DEFAULTS);
    setInStock(false);
    setSort('createdAt');
    setPage(1);
    setSearch('');
    setQ('');
    setParams({}, { replace: true });
  };

  const addToCart = (p) => {
    addItem({ ...p, _id: p._id || p.id }, 1);
    toast.success('Added to cart', p.name);
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const priceMin = filters?.priceRange?.min;
  const priceMax = filters?.priceRange?.max;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Catalog"
        subtitle={pagination ? `${formatNumber(pagination.total)} products across the mall` : 'Browse products across mall stores'}
      />

      {/* Search & Filter Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex-1 min-w-0">
            <SearchInput value={search} onChange={onSearch} placeholder="Search products, brands…" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              aria-label="Category"
              className="select lg:w-44"
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
            >
              <option value="">All categories</option>
              {(filters?.categories || []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              aria-label="Brand"
              className="select lg:w-40"
              value={form.brand}
              onChange={(e) => setField('brand', e.target.value)}
            >
              <option value="">All brands</option>
              {(filters?.brands || []).map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <select
              aria-label="Sort products"
              className="select lg:w-44"
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
            >
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant={showFilters || extraActiveCount > 0 ? 'primary' : 'secondary'}
              size="md"
              icon={SlidersHorizontal}
              className="flex-1 lg:flex-initial"
              onClick={() => setShowFilters((s) => !s)}
            >
              Filters{extraActiveCount > 0 ? ` (${extraActiveCount})` : ''}
            </Button>
            {hasAnyFilter ? (
              <Button variant="ghost" size="md" icon={RotateCcw} onClick={reset} aria-label="Reset filters" title="Reset filters" />
            ) : null}
          </div>
        </div>

        {showFilters ? (
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7">
            <Select label="Type" value={form.type} onChange={(e) => setField('type', e.target.value)}>
              <option value="">All types</option>
              {(filters?.types || []).map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Select label="Color" value={form.color} onChange={(e) => setField('color', e.target.value)}>
              <option value="">Any</option>
              {(filters?.colors || []).map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select label="Size" value={form.size} onChange={(e) => setField('size', e.target.value)}>
              <option value="">Any</option>
              {(filters?.sizes || []).map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Input
              label="Min price"
              type="number"
              min="0"
              placeholder={priceMin != null ? String(priceMin) : '0'}
              value={form.minPrice}
              onChange={(e) => setField('minPrice', e.target.value)}
            />
            <Input
              label="Max price"
              type="number"
              min="0"
              placeholder={priceMax != null ? String(priceMax) : 'Any'}
              value={form.maxPrice}
              onChange={(e) => setField('maxPrice', e.target.value)}
            />
            <Select label="Rating" value={form.minRating} onChange={(e) => setField('minRating', e.target.value)}>
              <option value="">Any rating</option>
              <option value="4">4★ &amp; up</option>
              <option value="3">3★ &amp; up</option>
              <option value="2">2★ &amp; up</option>
            </Select>
            <div className="flex items-end pb-2">
              <Switch checked={inStock} onChange={(v) => { setInStock(v); setPage(1); }} label="In stock only" />
            </div>
          </div>
        ) : null}
      </Card>

      {/* Product Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !products.length ? (
        <EmptyState
          icon={Compass}
          title="No products found"
          description="Try adjusting your filters or search terms."
          action={<Button variant="secondary" size="sm" icon={RotateCcw} onClick={reset}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => {
            const pid = p._id || p.id;
            const selected = compareIds.includes(pid);
            return (
              <ProductCard
                key={pid}
                product={p}
                footer={
                  <div className="flex items-center gap-2">
                    <Button size="sm" className="flex-1" onClick={() => addToCart(p)} disabled={(p.stock ?? 1) <= 0}>
                      Add to cart
                    </Button>
                    <Button
                      size="sm"
                      variant={selected ? 'secondary' : 'ghost'}
                      icon={selected ? X : Scale}
                      onClick={() => toggleCompare(pid)}
                      title={selected ? 'Remove from compare' : 'Add to compare'}
                    >
                      {selected ? 'Added' : 'Compare'}
                    </Button>
                  </div>
                }
              />
            );
          })}
        </div>
      )}

      <Pagination page={pagination?.page || 1} pages={pagination?.pages || 1} onChange={setPage} />

      {compareIds.length >= 2 ? (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl">
          <Scale size={17} className="shrink-0 text-brand-600" />
          <span className="text-sm font-medium text-slate-700">{compareIds.length} products selected</span>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setCompareIds([])}>Clear</Button>
            <Link to={`/customer/compare?ids=${compareIds.join(',')}`} className="btn-primary btn-sm">Compare</Link>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default Catalog;
