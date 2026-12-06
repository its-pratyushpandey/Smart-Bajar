import { useEffect, useMemo, useState } from 'react';
import { Store, Plus, Pencil, Trash2, Star, Mail, Phone, Globe } from 'lucide-react';
import {
  Button, Card, Badge, Input, Textarea, Select, SearchInput,
  TableSkeleton, ErrorState, EmptyState, Modal, ConfirmDialog, Pagination, Switch, Avatar,
} from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { shopService } from '../../lib/services.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatNumber, titleCase } from '../../lib/utils.js';

const LIMIT = 10;

const SHOP_STATUSES = ['active', 'inactive', 'suspended', 'pending'];
const SHOP_STATUS_VARIANT = {
  active: 'success',
  pending: 'warning',
  suspended: 'danger',
  inactive: 'neutral',
};

const addressToText = (address) => {
  if (!address) return '';
  if (typeof address === 'string') return address;
  return [address.line1, address.city, address.state, address.postalCode].filter(Boolean).join(', ');
};

const EMPTY_FORM = {
  name: '',
  category: '',
  description: '',
  mallName: '',
  floor: '',
  unitNumber: '',
  locationTag: '',
  logo: '',
  coverImage: '',
  contact: { phone: '', email: '', website: '' },
  address: '',
  openingHours: '',
  status: 'active',
  isActive: true,
};

const normalizeCategories = (body) => {
  const arr = body?.data ?? body ?? [];
  if (!Array.isArray(arr)) return [];
  return arr.map((c) => (typeof c === 'string' ? c : c?._id || c?.name || c?.category)).filter(Boolean);
};

const AdminShops = () => {
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');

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
    () => shopService.list({ page, limit: LIMIT, q: debouncedQ || undefined, category: category || undefined, status: status || undefined }),
    [page, debouncedQ, category, status]
  );
  const catFetch = useFetch(() => shopService.categories(), []);

  const shops = list.data?.data || [];
  const pagination = list.data?.pagination || {};

  const categories = useMemo(() => {
    const fromApi = normalizeCategories(catFetch.data);
    const fromShops = shops.map((s) => s.category).filter(Boolean);
    return Array.from(new Set([...fromApi, ...fromShops])).filter(Boolean).sort();
  }, [catFetch.data, shops]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (shop) => {
    setEditing(shop);
    setForm({
      name: shop.name || '',
      category: shop.category || '',
      description: shop.description || '',
      mallName: shop.mallName || '',
      floor: shop.floor || '',
      unitNumber: shop.unitNumber || '',
      locationTag: shop.locationTag || '',
      logo: shop.logo || '',
      coverImage: shop.coverImage || '',
      contact: {
        phone: shop.contact?.phone || '',
        email: shop.contact?.email || '',
        website: shop.contact?.website || '',
      },
      address: addressToText(shop.address),
      openingHours: shop.openingHours || '',
      status: shop.status || 'active',
      isActive: shop.isActive ?? true,
    });
    setModalOpen(true);
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setContact = (key, value) => setForm((f) => ({ ...f, contact: { ...f.contact, [key]: value } }));

  const submit = async () => {
    if (!form.name.trim() || !form.category.trim()) {
      toast.error('Missing details', 'Shop name and category are required.');
      return;
    }
    try {
      await save(async () => {
        const { address, ...rest } = form;
        const payload = { ...rest, name: form.name.trim(), category: form.category.trim() };
        if (address) payload.address = { line1: address };
        if (editing) return shopService.update(editing._id, payload);
        return shopService.create(payload);
      });
      toast.success(editing ? 'Shop updated' : 'Shop created', form.name);
      setModalOpen(false);
      list.refresh();
    } catch (err) {
      toast.error('Could not save shop', err?.message);
    }
  };

  const onToggleActive = async (shop, checked) => {
    try {
      await toggle(() => shopService.update(shop._id, { isActive: checked }));
      list.refresh();
    } catch (err) {
      toast.error('Update failed', err?.message);
    }
  };

  const onDelete = async () => {
    if (!confirm) return;
    try {
      await save(() => shopService.remove(confirm._id));
      toast.success('Shop deleted', confirm.name);
      setConfirm(null);
      list.refresh();
    } catch (err) {
      toast.error('Delete failed', err?.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Shops"
        subtitle="Manage stores operating inside the mall."
        action={
          <Button icon={Plus} onClick={openCreate}>
            Add shop
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search shops…" />
          <Select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{titleCase(c)}</option>
            ))}
          </Select>
          <Select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {SHOP_STATUSES.map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </Select>
          <div className="flex items-center justify-end">
            <span className="text-xs font-medium text-slate-500">{formatNumber(pagination.total ?? shops.length)} shops</span>
          </div>
        </div>
      </Card>

      {list.loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !shops.length ? (
        <EmptyState
          icon={Store}
          title="No shops found"
          description="Try adjusting your filters or add a new shop."
          action={<Button icon={Plus} onClick={openCreate}>Add shop</Button>}
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Shop</th>
                    <th>Category</th>
                    <th>Owner</th>
                    <th className="text-right">Products</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th>Active</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shops.map((shop) => (
                    <tr key={shop._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          {shop.logo ? (
                            <img src={shop.logo} alt={shop.name} className="h-9 w-9 shrink-0 rounded-lg object-cover bg-slate-100" />
                          ) : (
                            <Avatar name={shop.name} size={36} className="rounded-lg" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{shop.name}</p>
                            <p className="truncate text-xs text-slate-400">
                              {[shop.floor, shop.unitNumber].filter(Boolean).join(' · ') || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="text-slate-600">{titleCase(shop.category || '—')}</td>
                      <td>
                        {shop.owner ? (
                          <div className="max-w-[180px]">
                            <p className="truncate text-sm text-slate-800">{shop.owner.name}</p>
                            <p className="truncate text-xs text-slate-400">{shop.owner.email}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="text-right font-medium tabular-nums text-slate-700">
                        {formatNumber(shop.productsCount ?? 0)}
                      </td>
                      <td>
                        {shop.rating ? (
                          <span className="inline-flex items-center gap-1 text-sm font-medium text-amber-600">
                            <Star size={13} className="fill-amber-400 text-amber-400" />
                            {Number(shop.rating).toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td>
                        <Badge variant={SHOP_STATUS_VARIANT[shop.status] || 'neutral'}>
                          {titleCase(shop.status || 'unknown')}
                        </Badge>
                      </td>
                      <td>
                        <Switch
                          checked={Boolean(shop.isActive)}
                          onChange={(checked) => onToggleActive(shop, checked)}
                        />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(shop)}
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
                            title="Edit shop"
                            aria-label={`Edit ${shop.name}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirm(shop)}
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete shop"
                            aria-label={`Delete ${shop.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {shops.map((shop) => (
              <Card key={shop._id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {shop.logo ? (
                      <img src={shop.logo} alt={shop.name} className="h-10 w-10 shrink-0 rounded-lg object-cover bg-slate-100" />
                    ) : (
                      <Avatar name={shop.name} size={40} className="rounded-lg" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{shop.name}</p>
                      <p className="truncate text-xs text-slate-500">{titleCase(shop.category || '—')}</p>
                    </div>
                  </div>
                  <Badge variant={SHOP_STATUS_VARIANT[shop.status] || 'neutral'}>
                    {titleCase(shop.status || 'unknown')}
                  </Badge>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <div>
                    <span className="text-slate-400">Location: </span>
                    {[shop.floor, shop.unitNumber].filter(Boolean).join(' · ') || '—'}
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400">Products: </span>
                    <span className="font-semibold text-slate-700 tabular-nums">{formatNumber(shop.productsCount ?? 0)}</span>
                  </div>
                  {shop.owner ? (
                    <div className="col-span-2 truncate">
                      <span className="text-slate-400">Owner: </span>
                      {shop.owner.name} ({shop.owner.email})
                    </div>
                  ) : null}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Switch
                    checked={Boolean(shop.isActive)}
                    onChange={(checked) => onToggleActive(shop, checked)}
                    label={shop.isActive ? 'Active' : 'Inactive'}
                  />
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(shop)}>Edit</Button>
                    <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" icon={Trash2} onClick={() => setConfirm(shop)} aria-label="Delete" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Pagination page={pagination.page || page} pages={pagination.pages || 0} onChange={setPage} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit shop' : 'Add shop'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button loading={saving} onClick={submit}>{editing ? 'Save changes' : 'Create shop'}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Shop name" required value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Nova Electronics" />
          <Select label="Category" required value={form.category} onChange={(e) => setField('category', e.target.value)}>
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c} value={c}>{titleCase(c)}</option>
            ))}
            {form.category && !categories.includes(form.category) ? (
              <option value={form.category}>{titleCase(form.category)}</option>
            ) : null}
          </Select>
          <div className="sm:col-span-2">
            <Textarea label="Description" rows={3} value={form.description} onChange={(e) => setField('description', e.target.value)} placeholder="Short description of the shop…" />
          </div>
          <Input label="Mall name" value={form.mallName} onChange={(e) => setField('mallName', e.target.value)} placeholder="e.g. Central Mall" />
          <Input label="Floor" value={form.floor} onChange={(e) => setField('floor', e.target.value)} placeholder="e.g. 2nd Floor" />
          <Input label="Unit number" value={form.unitNumber} onChange={(e) => setField('unitNumber', e.target.value)} placeholder="e.g. F2-14" />
          <Input label="Location tag" value={form.locationTag} onChange={(e) => setField('locationTag', e.target.value)} placeholder="e.g. Near main atrium" />
          <Input label="Opening hours" value={form.openingHours} onChange={(e) => setField('openingHours', e.target.value)} placeholder="e.g. 10:00 AM – 9:00 PM" />
          <Input label="Logo URL" value={form.logo} onChange={(e) => setField('logo', e.target.value)} placeholder="https://…" />
          <Input label="Cover image URL" value={form.coverImage} onChange={(e) => setField('coverImage', e.target.value)} placeholder="https://…" />
          <Input label="Contact phone" icon={Phone} value={form.contact.phone} onChange={(e) => setContact('phone', e.target.value)} placeholder="+91…" />
          <Input label="Contact email" icon={Mail} value={form.contact.email} onChange={(e) => setContact('email', e.target.value)} placeholder="shop@example.com" />
          <div className="sm:col-span-2">
            <Input label="Website" icon={Globe} value={form.contact.website} onChange={(e) => setContact('website', e.target.value)} placeholder="https://…" />
          </div>
          <div className="sm:col-span-2">
            <Textarea label="Address" rows={2} value={form.address} onChange={(e) => setField('address', e.target.value)} placeholder="Street, area, city, PIN…" />
          </div>
          <Select label="Status" value={form.status} onChange={(e) => setField('status', e.target.value)}>
            {SHOP_STATUSES.map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </Select>
          <div className="flex items-end">
            <label className="flex h-[40px] w-full items-center gap-3 rounded-lg border border-slate-200 px-3.5">
              <Switch checked={form.isActive} onChange={(checked) => setField('isActive', checked)} />
              <span className="text-sm text-slate-600">Active & visible</span>
            </label>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={onDelete}
        loading={saving}
        title="Delete shop"
        message={`Are you sure you want to delete "${confirm?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
};

export default AdminShops;
