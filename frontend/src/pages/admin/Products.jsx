import { useEffect, useMemo, useState } from 'react';
import { Package, Plus, Pencil, Trash2 } from 'lucide-react';
import {
  Button, Card, Badge, Input, Textarea, Select, SearchInput,
  TableSkeleton, ErrorState, EmptyState, Modal, ConfirmDialog, Pagination, Switch,
} from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { productService, shopService } from '../../lib/services.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency, formatNumber, titleCase } from '../../lib/utils.js';

const LIMIT = 10;
const SALE_STATUSES = ['on_sale', 'not_on_sale', 'scheduled'];

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: '',
  brand: '',
  type: '',
  color: '',
  size: '',
  price: '',
  mrp: '',
  taxPercent: '',
  discountPercent: '',
  stock: '',
  lowStockThreshold: '',
  images: '',
  saleStatus: 'not_on_sale',
  isActive: true,
  shop: '',
};

const stockInfo = (product) => {
  const stock = Number(product.stock) || 0;
  const threshold = Number(product.lowStockThreshold) || 0;
  if (stock <= 0) return { label: 'Out of stock', variant: 'danger' };
  if (stock <= threshold) return { label: 'Low stock', variant: 'warning' };
  return { label: 'In stock', variant: 'success' };
};

const AdminProducts = () => {
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [category, setCategory] = useState('');
  const [shopFilter, setShopFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirm, setConfirm] = useState(null);

  const [save, { loading: saving }] = useAsyncAction();
  const [toggle] = useAsyncAction();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 400);
    return () => clearTimeout(t);
  }, [q]);

  const list = useFetch(
    () => productService.list({ status: 'all', page, limit: LIMIT, q: debouncedQ || undefined, category: category || undefined, shop: shopFilter || undefined }),
    [page, debouncedQ, category, shopFilter]
  );
  const shopFetch = useFetch(() => shopService.list({ limit: 100 }), []);

  const products = list.data?.data || [];
  const pagination = list.data?.pagination || {};
  const shops = shopFetch.data?.data || [];

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))).sort(),
    [products]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name || '',
      sku: product.sku || '',
      category: product.category || '',
      brand: product.brand || '',
      type: product.type || '',
      color: product.color || '',
      size: product.size || '',
      price: product.price ?? '',
      mrp: product.mrp ?? '',
      taxPercent: product.taxPercent ?? '',
      discountPercent: product.discountPercent ?? '',
      stock: product.stock ?? '',
      lowStockThreshold: product.lowStockThreshold ?? '',
      images: Array.isArray(product.images) ? product.images.join(', ') : product.image || '',
      saleStatus: product.saleStatus || 'not_on_sale',
      isActive: product.isActive ?? true,
      shop: product.shop?._id || product.shop || '',
    });
    setModalOpen(true);
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    if (!form.name.trim() || !form.shop) {
      toast.error('Missing details', 'Product name and shop are required.');
      return;
    }
    try {
      await save(async () => {
        const payload = {
          ...form,
          name: form.name.trim(),
          price: Number(form.price) || 0,
          mrp: Number(form.mrp) || 0,
          taxPercent: Number(form.taxPercent) || 0,
          discountPercent: Number(form.discountPercent) || 0,
          stock: Number(form.stock) || 0,
          lowStockThreshold: Number(form.lowStockThreshold) || 0,
          images: form.images
            ? form.images.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean)
            : [],
        };
        if (editing) return productService.update(editing._id, payload);
        return productService.create(payload);
      });
      toast.success(editing ? 'Product updated' : 'Product created', form.name);
      setModalOpen(false);
      list.refresh();
    } catch (err) {
      toast.error('Could not save product', err?.message);
    }
  };

  const onToggleActive = async (product, checked) => {
    try {
      await toggle(() => productService.update(product._id, { isActive: checked }));
      list.refresh();
    } catch (err) {
      toast.error('Update failed', err?.message);
    }
  };

  const onDelete = async () => {
    if (!confirm) return;
    try {
      await save(() => productService.remove(confirm._id));
      toast.success('Product deleted', confirm.name);
      setConfirm(null);
      list.refresh();
    } catch (err) {
      toast.error('Delete failed', err?.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        subtitle="Catalogue across all mall shops."
        icon={Package}
        action={
          <Button icon={Plus} onClick={openCreate}>
            Add product
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search products…" />
          <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{titleCase(c)}</option>
            ))}
          </Select>
          <Select value={shopFilter} onChange={(e) => { setShopFilter(e.target.value); setPage(1); }} aria-label="Filter by shop">
            <option value="">All shops</option>
            {shops.map((s) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </Select>
          <div className="flex items-center justify-end">
            <span className="text-xs text-slate-400">{pagination.total ?? products.length} products</span>
          </div>
        </div>
      </Card>

      {list.loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !products.length ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description="Try adjusting your filters or add a product."
          action={<Button icon={Plus} onClick={openCreate}>Add product</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Shop</th>
                  <th className="text-right">Price</th>
                  <th>Stock</th>
                  <th>Active</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const info = stockInfo(p);
                  return (
                    <tr key={p._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          {p.images?.[0] || p.image ? (
                            <img src={p.images?.[0] || p.image} alt={p.name} className="h-9 w-9 shrink-0 rounded-lg object-cover bg-slate-100" />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-400">
                              {(p.name || 'P')[0]}
                            </span>
                          )}
                          <div className="min-w-0 max-w-[220px]">
                            <p className="truncate font-semibold text-slate-800">{p.name}</p>
                            <p className="truncate text-xs text-slate-400">{[p.brand, p.sku].filter(Boolean).join(' · ') || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-slate-600">{titleCase(p.category || '—')}</td>
                      <td className="whitespace-nowrap text-slate-500">{p.shop?.name || '—'}</td>
                      <td className="text-right font-semibold tabular-nums text-slate-800">{formatCurrency(p.price)}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Badge variant={info.variant}>{info.label}</Badge>
                          <span className="text-xs text-slate-400 tabular-nums">{formatNumber(p.stock)}</span>
                        </div>
                      </td>
                      <td>
                        <Switch checked={Boolean(p.isActive)} onChange={(checked) => onToggleActive(p, checked)} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
                            title="Edit product"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirm(p)}
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete product"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Pagination page={pagination.page || page} pages={pagination.pages || 0} onChange={setPage} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit product' : 'Add product'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button loading={saving} onClick={submit}>{editing ? 'Save changes' : 'Create product'}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Select label="Shop" required value={form.shop} onChange={(e) => setField('shop', e.target.value)}>
              <option value="">Select shop</option>
              {shops.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </Select>
          </div>
          <Input label="Product name" required value={form.name} onChange={(e) => setField('name', e.target.value)} />
          <Input label="SKU" value={form.sku} onChange={(e) => setField('sku', e.target.value)} placeholder="e.g. SKU-0001" />
          <Input label="Category" value={form.category} onChange={(e) => setField('category', e.target.value)} />
          <Input label="Brand" value={form.brand} onChange={(e) => setField('brand', e.target.value)} />
          <Input label="Type" value={form.type} onChange={(e) => setField('type', e.target.value)} />
          <Input label="Color" value={form.color} onChange={(e) => setField('color', e.target.value)} />
          <Input label="Size" value={form.size} onChange={(e) => setField('size', e.target.value)} />
          <Input label="Price (₹)" type="number" value={form.price} onChange={(e) => setField('price', e.target.value)} />
          <Input label="MRP (₹)" type="number" value={form.mrp} onChange={(e) => setField('mrp', e.target.value)} />
          <Input label="Tax %" type="number" value={form.taxPercent} onChange={(e) => setField('taxPercent', e.target.value)} />
          <Input label="Discount %" type="number" value={form.discountPercent} onChange={(e) => setField('discountPercent', e.target.value)} />
          <Input label="Stock" type="number" value={form.stock} onChange={(e) => setField('stock', e.target.value)} />
          <Input label="Low stock threshold" type="number" value={form.lowStockThreshold} onChange={(e) => setField('lowStockThreshold', e.target.value)} />
          <Select label="Sale status" value={form.saleStatus} onChange={(e) => setField('saleStatus', e.target.value)}>
            {SALE_STATUSES.map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </Select>
          <div className="flex items-end">
            <label className="flex h-[46px] w-full items-center gap-3 rounded-xl border border-slate-300 px-3.5">
              <Switch checked={form.isActive} onChange={(checked) => setField('isActive', checked)} />
              <span className="text-sm text-slate-600">Active</span>
            </label>
          </div>
          <div className="sm:col-span-2">
            <Textarea label="Image URLs" rows={2} value={form.images} onChange={(e) => setField('images', e.target.value)} placeholder="Comma or newline separated image URLs" />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={onDelete}
        loading={saving}
        title="Delete product"
        message={`Delete "${confirm?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
};

export default AdminProducts;
