import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Plus, Pencil, Trash2, AlertTriangle, Store, Save } from 'lucide-react';
import { PageHeader, KpiCard } from '../../components/common/index.jsx';
import {
  Button,
  Card,
  Badge,
  StatusBadge,
  SearchInput,
  Select,
  Input,
  Textarea,
  Field,
  Switch,
  Modal,
  ConfirmDialog,
  Pagination,
  TableSkeleton,
  EmptyState,
  ErrorState,
} from '../../components/ui/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { productService, shopService } from '../../lib/services.js';
import { formatCurrency, formatNumber, debounce, titleCase } from '../../lib/utils.js';

const LIMIT = 10;

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'price', label: 'Price: Low to High' },
  { value: '-price', label: 'Price: High to Low' },
  { value: 'stock', label: 'Stock: Low to High' },
  { value: 'name', label: 'Name A–Z' },
];

const SALE_VARIANTS = { on_sale: 'success', not_on_sale: 'neutral', scheduled: 'info' };

const EMPTY_PRODUCT = {
  name: '',
  category: '',
  subCategory: '',
  brand: '',
  type: '',
  color: '',
  size: '',
  material: '',
  gender: 'unisex',
  description: '',
  price: '',
  mrp: '',
  taxPercent: '',
  discountPercent: '',
  stock: '',
  lowStockThreshold: '',
  images: '',
  tags: '',
  saleStatus: 'not_on_sale',
  isActive: true,
};

const toForm = (p) => ({
  ...EMPTY_PRODUCT,
  name: p.name || '',
  category: p.category || '',
  subCategory: p.subCategory || '',
  brand: p.brand || '',
  type: p.type || '',
  color: p.color || '',
  size: p.size || '',
  material: p.material || '',
  gender: p.gender || 'unisex',
  description: p.description || '',
  price: p.price ?? '',
  mrp: p.mrp ?? '',
  taxPercent: p.taxPercent ?? '',
  discountPercent: p.discountPercent ?? '',
  stock: p.stock ?? '',
  lowStockThreshold: p.lowStockThreshold ?? '',
  images: (p.images || []).join(', '),
  tags: (p.tags || []).join(', '),
  saleStatus: p.saleStatus || 'not_on_sale',
  isActive: p.isActive !== false,
});

const availabilityOf = (p) => {
  const stock = p.stock ?? 0;
  if (stock <= 0) return 'out_of_stock';
  if (stock <= (p.lowStockThreshold ?? 10)) return 'low_stock';
  return 'in_stock';
};

export default function ShopProducts() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('-createdAt');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [confirmDel, setConfirmDel] = useState(null);
  const [saving, savingAction] = useAsyncAction();

  const debouncedSetQ = useRef(debounce((v) => { setQ(v); setPage(1); }, 400)).current;
  useEffect(() => { debouncedSetQ(search); }, [search, debouncedSetQ]);

  const { data: shopData } = useFetch(() => shopService.mine(), []);
  const shopId = shopData?.data?._id || null;

  const { data: filtersData } = useFetch(() => productService.filters(), []);
  const categories = filtersData?.data?.categories || [];

  const { data, loading, error, refresh, setData } = useFetch(
    () => productService.list({ mine: 'true', status: 'all', q, category, sort, page, limit: LIMIT }),
    [q, category, sort, page]
  );

  const products = data?.data || [];
  const pagination = data?.pagination;

  const overview = useMemo(() => {
    const active = products.filter((p) => p.isActive).length;
    const low = products.filter((p) => availabilityOf(p) === 'low_stock').length;
    const out = products.filter((p) => availabilityOf(p) === 'out_of_stock').length;
    return { total: pagination?.total ?? products.length, active, low, out };
  }, [products, pagination]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_PRODUCT);
    setModalOpen(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setForm(toForm(p));
    setModalOpen(true);
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    category: form.category.trim(),
    subCategory: form.subCategory.trim(),
    brand: form.brand.trim(),
    type: form.type.trim(),
    color: form.color.trim(),
    size: form.size.trim(),
    material: form.material.trim(),
    gender: form.gender,
    description: form.description.trim(),
    price: Number(form.price) || 0,
    mrp: form.mrp === '' ? 0 : Number(form.mrp),
    taxPercent: form.taxPercent === '' ? 0 : Number(form.taxPercent),
    discountPercent: form.discountPercent === '' ? 0 : Number(form.discountPercent),
    stock: Number(form.stock) || 0,
    lowStockThreshold: form.lowStockThreshold === '' ? 10 : Number(form.lowStockThreshold),
    images: form.images.split(',').map((s) => s.trim()).filter(Boolean),
    tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
    saleStatus: form.saleStatus,
    isActive: form.isActive,
  });

  const save = async () => {
    if (!form.name.trim() || !form.category.trim()) {
      toast.error('Missing details', 'Product name and category are required.');
      return;
    }
    if (!editing && !shopId) {
      toast.error('No shop found', 'Create your shop before adding products.');
      return;
    }
    await saving(async () => {
      const payload = buildPayload();
      if (editing) {
        await productService.update(editing._id, payload);
        toast.success('Product updated', `"${payload.name}" was saved.`);
      } else {
        await productService.create({ ...payload, shop: shopId });
        toast.success('Product created', `"${payload.name}" was added.`);
      }
      setModalOpen(false);
      await refresh();
    }).catch((err) => toast.error('Save failed', err?.message || savingAction.error));
  };

  const toggleActive = async (p, value) => {
    try {
      await productService.update(p._id, { isActive: value });
      setData((prev) => (prev ? { ...prev, data: prev.data.map((x) => (x._id === p._id ? { ...x, isActive: value } : x)) } : prev));
      toast.success(value ? 'Product activated' : 'Product deactivated');
    } catch (err) {
      toast.error('Update failed', err?.message);
    }
  };

  const remove = async () => {
    try {
      await productService.remove(confirmDel._id);
      toast.success('Product deleted');
      setConfirmDel(null);
      await refresh();
    } catch (err) {
      toast.error('Delete failed', err?.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        subtitle="Manage your product catalogue"
        icon={Package}
        action={<Button icon={Plus} onClick={openCreate} disabled={!shopId}>Add product</Button>}
      />

      {!shopId ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-center gap-3">
            <span className="kpi-chip bg-amber-100 text-amber-600"><AlertTriangle size={18} /></span>
            <p className="text-sm font-medium text-amber-800">You need a shop before you can add products.</p>
          </div>
          <Link to="/shop/shop"><Button size="sm" icon={Store}>Create your shop</Button></Link>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Products" value={formatNumber(overview.total)} icon={Package} tone="brand" />
        <KpiCard label="Active" value={formatNumber(overview.active)} icon={Package} tone="success" />
        <KpiCard label="Low stock" value={formatNumber(overview.low)} icon={AlertTriangle} tone="warning" />
        <KpiCard label="Out of stock" value={formatNumber(overview.out)} icon={AlertTriangle} tone="danger" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search products…" className="sm:w-72" />
          <div className="flex flex-1 flex-wrap gap-3">
            <div className="w-full sm:w-48">
              <select className="select" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                <option value="">All categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="w-full sm:w-52">
              <select className="select" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-5"><TableSkeleton rows={6} cols={6} /></div>
        ) : error ? (
          <div className="p-5"><ErrorState message={error} onRetry={refresh} /></div>
        ) : products.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Package}
              title="No products yet"
              description="Add your first product to start selling in the mall."
              action={<Button icon={Plus} onClick={openCreate} disabled={!shopId}>Add product</Button>}
            />
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Brand</th>
                  <th className="text-right">Price</th>
                  <th>Stock</th>
                  <th>Sale</th>
                  <th>Active</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const availability = availabilityOf(p);
                  return (
                    <tr key={p._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {p.images?.[0] ? (
                              <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-sm font-bold text-slate-300">{(p.name || 'P')[0]}</div>
                            )}
                          </div>
                          <div className="min-w-0 max-w-[210px]">
                            <p className="truncate font-medium text-slate-800">{p.name}</p>
                            <p className="truncate text-xs text-slate-400">{[p.sku, p.color, p.size].filter(Boolean).join(' · ') || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-slate-600">{p.category}</td>
                      <td className="text-slate-600">{p.brand || '—'}</td>
                      <td className="text-right font-semibold tabular-nums">{formatCurrency(p.price)}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums text-slate-700">{p.stock ?? 0}</span>
                          <StatusBadge status={availability} type="availability" />
                        </div>
                      </td>
                      <td><Badge variant={SALE_VARIANTS[p.saleStatus] || 'neutral'}>{titleCase(p.saleStatus || 'not_on_sale')}</Badge></td>
                      <td><Switch checked={p.isActive} onChange={(v) => toggleActive(p, v)} /></td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(p)} aria-label="Edit" />
                          <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" icon={Trash2} onClick={() => setConfirmDel(p)} aria-label="Delete" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination && products.length ? (
          <div className="border-t border-slate-100 px-5 py-4">
            <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
          </div>
        ) : null}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit product' : 'Add product'}
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button icon={Save} loading={saving} onClick={save}>{editing ? 'Save changes' : 'Create product'}</Button></>}
      >
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Cotton Crew T-Shirt" />
            <Input label="Category" required value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Apparel" />
            <Input label="Sub-category" value={form.subCategory} onChange={(e) => set('subCategory', e.target.value)} />
            <Input label="Brand" value={form.brand} onChange={(e) => set('brand', e.target.value)} />
            <Input label="Type" value={form.type} onChange={(e) => set('type', e.target.value)} />
            <Input label="Color" value={form.color} onChange={(e) => set('color', e.target.value)} />
            <Input label="Size" value={form.size} onChange={(e) => set('size', e.target.value)} />
            <Input label="Material" value={form.material} onChange={(e) => set('material', e.target.value)} />
            <Select label="Gender" value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              {['unisex', 'men', 'women', 'kids'].map((g) => <option key={g} value={g}>{titleCase(g)}</option>)}
            </Select>
            <Select label="Sale status" value={form.saleStatus} onChange={(e) => set('saleStatus', e.target.value)}>
              {['not_on_sale', 'on_sale', 'scheduled'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
            </Select>
          </div>

          <Textarea label="Description" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Price (₹)" type="number" required value={form.price} onChange={(e) => set('price', e.target.value)} />
            <Input label="MRP (₹)" type="number" value={form.mrp} onChange={(e) => set('mrp', e.target.value)} />
            <Input label="Tax %" type="number" value={form.taxPercent} onChange={(e) => set('taxPercent', e.target.value)} />
            <Input label="Discount %" type="number" value={form.discountPercent} onChange={(e) => set('discountPercent', e.target.value)} />
            <Input label="Stock" type="number" value={form.stock} onChange={(e) => set('stock', e.target.value)} />
            <Input label="Low stock threshold" type="number" value={form.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} />
          </div>

          <Input label="Image URLs" hint="Comma-separated URLs" value={form.images} onChange={(e) => set('images', e.target.value)} placeholder="https://…, https://…" />
          <Input label="Tags" hint="Comma-separated" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="summer, casual, cotton" />

          <Field label="Status">
            <Switch checked={form.isActive} onChange={(v) => set('isActive', v)} label="Active (visible to customers)" />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDel)}
        onClose={() => setConfirmDel(null)}
        onConfirm={remove}
        title="Delete product?"
        message={`"${confirmDel?.name}" will be permanently removed from your catalogue.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
