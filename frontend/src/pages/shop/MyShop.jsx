import { useState } from 'react';
import { Store, Pencil, MapPin, Phone, Mail, Globe, Clock, Star, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/index.jsx';
import {
  Button,
  Card,
  CardHeader,
  Badge,
  Input,
  Textarea,
  Modal,
  Skeleton,
  ErrorState,
  RatingStars,
} from '../../components/ui/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { shopService } from '../../lib/services.js';
import { formatDate } from '../../lib/utils.js';

const EMPTY_SHOP = {
  name: '',
  category: '',
  description: '',
  mallName: 'Grand Smart Mall',
  floor: 'Ground Floor',
  unitNumber: '',
  locationTag: '',
  logo: '',
  coverImage: '',
  contact: { phone: '', email: '', website: '' },
  address: { line1: '', city: '', state: '', postalCode: '', country: 'India' },
  openingHours: '10:00 AM - 10:00 PM',
};

const toForm = (shop) => ({
  ...EMPTY_SHOP,
  ...shop,
  contact: { ...EMPTY_SHOP.contact, ...(shop.contact || {}) },
  address: { ...EMPTY_SHOP.address, ...(shop.address || {}) },
});

const ShopForm = ({ form, setForm }) => {
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setNested = (group, key, value) => setForm((f) => ({ ...f, [group]: { ...f[group], [key]: value } }));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Shop name" required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Urban Threads" />
        <Input label="Category" required value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Fashion" />
        <Textarea label="Description" className="sm:col-span-2" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Tell customers what your shop offers…" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Mall name" value={form.mallName} onChange={(e) => set('mallName', e.target.value)} />
        <Input label="Floor" value={form.floor} onChange={(e) => set('floor', e.target.value)} />
        <Input label="Unit number" value={form.unitNumber} onChange={(e) => set('unitNumber', e.target.value)} placeholder="e.g. G-21" />
        <Input label="Location tag" className="sm:col-span-3" value={form.locationTag} onChange={(e) => set('locationTag', e.target.value)} placeholder="Near central atrium" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Logo URL" value={form.logo} onChange={(e) => set('logo', e.target.value)} placeholder="https://…" />
        <Input label="Cover image URL" value={form.coverImage} onChange={(e) => set('coverImage', e.target.value)} placeholder="https://…" />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Contact</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Phone" value={form.contact.phone} onChange={(e) => setNested('contact', 'phone', e.target.value)} />
          <Input label="Email" type="email" value={form.contact.email} onChange={(e) => setNested('contact', 'email', e.target.value)} />
          <Input label="Website" value={form.contact.website} onChange={(e) => setNested('contact', 'website', e.target.value)} />
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Address</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Address line" className="sm:col-span-2" value={form.address.line1} onChange={(e) => setNested('address', 'line1', e.target.value)} />
          <Input label="City" value={form.address.city} onChange={(e) => setNested('address', 'city', e.target.value)} />
          <Input label="State" value={form.address.state} onChange={(e) => setNested('address', 'state', e.target.value)} />
          <Input label="Postal code" value={form.address.postalCode} onChange={(e) => setNested('address', 'postalCode', e.target.value)} />
          <Input label="Country" value={form.address.country} onChange={(e) => setNested('address', 'country', e.target.value)} />
        </div>
      </div>

      <Input label="Opening hours" value={form.openingHours} onChange={(e) => set('openingHours', e.target.value)} placeholder="10:00 AM - 10:00 PM" />
    </div>
  );
};

export default function MyShop() {
  const toast = useToast();
  const { data, loading, error, refresh } = useFetch(() => shopService.mine(), []);
  const shop = data?.data || null;

  const [form, setForm] = useState(EMPTY_SHOP);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, savingAction] = useAsyncAction();

  const buildPayload = () => ({
    name: form.name.trim(),
    category: form.category.trim(),
    description: form.description.trim(),
    mallName: form.mallName.trim(),
    floor: form.floor.trim(),
    unitNumber: form.unitNumber.trim(),
    locationTag: form.locationTag.trim(),
    logo: form.logo.trim(),
    coverImage: form.coverImage.trim(),
    contact: { phone: form.contact.phone.trim(), email: form.contact.email.trim(), website: form.contact.website.trim() },
    address: {
      line1: form.address.line1.trim(),
      city: form.address.city.trim(),
      state: form.address.state.trim(),
      postalCode: form.address.postalCode.trim(),
      country: form.address.country.trim(),
    },
    openingHours: form.openingHours.trim(),
  });

  const openEdit = () => {
    setForm(toForm(shop || EMPTY_SHOP));
    setEditOpen(true);
  };

  const save = async () => {
    if (!form.name.trim() || !form.category.trim()) {
      toast.error('Missing details', 'Shop name and category are required.');
      return;
    }
    await saving(async () => {
      if (shop) {
        await shopService.update(shop._id, buildPayload());
        toast.success('Shop updated', 'Your shop profile has been saved.');
      } else {
        await shopService.create(buildPayload());
        toast.success('Shop created', 'Your shop is now live.');
      }
      await refresh();
      setEditOpen(false);
    }).catch((err) => toast.error('Save failed', err?.message || savingAction.error));
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Shop" subtitle="Manage your shop profile" icon={Store} />
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Shop" subtitle="Manage your shop profile" icon={Store} />
        <ErrorState message={error} onRetry={refresh} />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="space-y-6">
        <PageHeader title="Create your shop" subtitle="Set up your storefront to start selling" icon={Store} />
        <Card>
          <CardHeader title="Shop details" subtitle="This information is shown to customers" icon={Store} />
          <div className="p-5">
            <ShopForm form={form} setForm={setForm} />
            <div className="mt-6 flex justify-end">
              <Button icon={Save} loading={saving} onClick={save}>Create shop</Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const rating = Number(shop.rating) || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Shop"
        subtitle="Manage your shop profile and storefront details"
        icon={Store}
        action={<Button icon={Pencil} onClick={openEdit}>Edit shop</Button>}
      />

      <Card className="overflow-hidden">
        <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-slate-800 to-slate-900">
          {shop.coverImage ? (
            <img src={shop.coverImage} alt={shop.name} className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="-mt-12 flex items-end gap-4">
            <div className="h-24 w-24 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-card">
              {shop.logo ? (
                <img src={shop.logo} alt={shop.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-brand-600 text-3xl font-bold text-white">
                  {(shop.name || 'S')[0]}
                </div>
              )}
            </div>
            <div className="pb-1">
              <h2 className="text-xl font-bold text-slate-900">{shop.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge variant="brand">{shop.category}</Badge>
                <Badge variant={shop.status === 'active' ? 'success' : 'neutral'}>{shop.status}</Badge>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <RatingStars value={rating} />
                <span className="text-xs text-slate-500">{rating.toFixed(1)} · {shop.numReviews || 0} reviews</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Star size={14} className="text-amber-400" />
            Since {formatDate(shop.createdAt)}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="About" subtitle="Description & placement" icon={Store} />
          <div className="space-y-4 p-5">
            <p className="text-sm leading-relaxed text-slate-600">{shop.description || 'No description added yet.'}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 px-3.5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Mall</p>
                <p className="mt-1 text-sm font-medium text-slate-800">{shop.mallName || '—'}</p>
              </div>
              <div className="rounded-xl border border-slate-200 px-3.5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Floor</p>
                <p className="mt-1 text-sm font-medium text-slate-800">{shop.floor || '—'}</p>
              </div>
              <div className="rounded-xl border border-slate-200 px-3.5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Unit</p>
                <p className="mt-1 text-sm font-medium text-slate-800">{shop.unitNumber || '—'}</p>
              </div>
            </div>
            {shop.locationTag ? (
              <p className="inline-flex items-center gap-2 text-sm text-slate-500">
                <MapPin size={15} className="text-brand-500" /> {shop.locationTag}
              </p>
            ) : null}
          </div>
        </Card>

        <Card>
          <CardHeader title="Contact & hours" subtitle="How customers reach you" icon={Phone} />
          <div className="space-y-3 p-5 text-sm">
            <p className="flex items-center gap-2.5 text-slate-600">
              <Phone size={15} className="shrink-0 text-brand-500" /> {shop.contact?.phone || '—'}
            </p>
            <p className="flex items-center gap-2.5 text-slate-600">
              <Mail size={15} className="shrink-0 text-brand-500" /> {shop.contact?.email || '—'}
            </p>
            <p className="flex items-center gap-2.5 text-slate-600">
              <Globe size={15} className="shrink-0 text-brand-500" /> {shop.contact?.website || '—'}
            </p>
            <p className="flex items-center gap-2.5 text-slate-600">
              <Clock size={15} className="shrink-0 text-brand-500" /> {shop.openingHours || '—'}
            </p>
            <div className="flex items-start gap-2.5 border-t border-slate-100 pt-3 text-slate-600">
              <MapPin size={15} className="mt-0.5 shrink-0 text-brand-500" />
              <span>
                {shop.address?.line1 || '—'}
                {shop.address?.city ? <><br />{shop.address.city}{shop.address.state ? `, ${shop.address.state}` : ''} {shop.address.postalCode}</> : null}
                {shop.address?.country ? <><br />{shop.address.country}</> : null}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit shop"
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button><Button icon={Save} loading={saving} onClick={save}>Save changes</Button></>}
      >
        <ShopForm form={form} setForm={setForm} />
      </Modal>
    </div>
  );
}
