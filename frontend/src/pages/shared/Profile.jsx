import { useState } from 'react';
import { User as UserIcon, Mail, Phone, MapPin, Lock, Plus, Trash2, Star, Pencil, Wallet, BadgeCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { authService, loyaltyService } from '../../lib/services.js';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { PageHeader, KpiCard } from '../../components/common/index.jsx';
import { Button, Card, CardHeader, Field, Input, Modal, ConfirmDialog, Avatar, Badge, EmptyState } from '../../components/ui/index.jsx';
import { formatNumber, formatDate } from '../../lib/utils.js';
import { ROLES, ROLE_LABELS } from '../../lib/constants.js';

const EMPTY_ADDR = { label: 'Home', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', phone: '', isDefault: false };

export default function Profile() {
  const { user, updateUser, setLoyalty, loyalty } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '', avatar: user?.avatar || '' });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [savingProfile, profileAction] = useAsyncAction();
  const [savingPwd, pwdAction] = useAsyncAction();

  const [addrOpen, setAddrOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);
  const [confirmDel, setConfirmDel] = useState(null);

  const { data: loyaltyBalance, refresh: refreshLoyalty } = useFetch(
    () => (user?.role === ROLES.CUSTOMER ? loyaltyService.balance() : Promise.resolve(null)),
    [user?.role]
  );

  const saveProfile = async (e) => {
    e.preventDefault();
    await savingProfile(async () => {
      const res = await authService.updateProfile(profile);
      updateUser(res.data);
      toast.success('Profile updated', 'Your details were saved.');
    }).catch(() => toast.error('Update failed', profileAction.error));
  };

  const changePwd = async (e) => {
    e.preventDefault();
    await savingPwd(async () => {
      await authService.changePassword(pwd);
      setPwd({ currentPassword: '', newPassword: '' });
      toast.success('Password changed', 'Use your new password next time you sign in.');
    }).catch((err) => toast.error('Could not change password', err?.message));
  };

  const openAdd = () => {
    setEditing(null);
    setAddrForm(EMPTY_ADDR);
    setAddrOpen(true);
  };
  const openEdit = (a) => {
    setEditing(a);
    setAddrForm({ ...EMPTY_ADDR, ...a });
    setAddrOpen(true);
  };

  const saveAddress = async () => {
    try {
      const payload = { ...addrForm };
      if (editing) await authService.updateAddress(editing._id, payload);
      else await authService.addAddress(payload);
      const res = await authService.me();
      updateUser(res.data.user);
      toast.success(editing ? 'Address updated' : 'Address added');
      setAddrOpen(false);
    } catch (err) {
      toast.error('Could not save address', err?.message);
    }
  };

  const deleteAddress = async () => {
    try {
      await authService.deleteAddress(confirmDel._id);
      const res = await authService.me();
      updateUser(res.data.user);
      toast.success('Address removed');
      setConfirmDel(null);
    } catch (err) {
      toast.error('Could not remove address', err?.message);
    }
  };

  const isCustomer = user?.role === ROLES.CUSTOMER;

  return (
    <div className="space-y-6">
      <PageHeader title="Profile & Settings" subtitle="Manage your personal details, addresses and security." icon={UserIcon} />

      <Card className="overflow-hidden">
        <div className="h-24 surface-gradient bg-slate-900" />
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="-mt-10 flex items-end gap-4">
            <Avatar name={user?.name} src={user?.avatar} size={80} className="ring-4 ring-white" />
            <div className="pb-1">
              <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
              <p className="text-sm text-slate-500">{user?.email}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <Badge variant="brand"><BadgeCheck size={12} /> {ROLE_LABELS[user?.role]}</Badge>
                <span className="text-xs text-slate-400">Member since {formatDate(user?.createdAt)}</span>
              </div>
            </div>
          </div>
          {isCustomer && loyaltyBalance ? (
            <div className="flex gap-3">
              <KpiCard label="Loyalty Points" value={formatNumber(loyaltyBalance.points)} icon={Wallet} tone="accent" />
            </div>
          ) : null}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Personal information" subtitle="Update your contact details" icon={UserIcon} />
          <form onSubmit={saveProfile} className="space-y-4 p-5">
            <Input label="Full name" icon={UserIcon} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
            <Input label="Phone" icon={Phone} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+91 …" />
            <Input label="Avatar URL" icon={UserIcon} value={profile.avatar} onChange={(e) => setProfile({ ...profile, avatar: e.target.value })} placeholder="https://…" />
            <Field label="Email">
              <input className="input bg-slate-50" value={user?.email} disabled />
            </Field>
            <Button type="submit" loading={savingProfile}>Save changes</Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Security" subtitle="Change your password" icon={Lock} />
          <form onSubmit={changePwd} className="space-y-4 p-5">
            <Input label="Current password" type="password" icon={Lock} value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} required />
            <Input label="New password" type="password" icon={Lock} value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} required placeholder="At least 6 characters" />
            <Button type="submit" variant="secondary" loading={savingPwd}>Update password</Button>
          </form>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Saved addresses"
          subtitle="Delivery addresses used at checkout"
          icon={MapPin}
          action={<Button size="sm" icon={Plus} onClick={openAdd}>Add address</Button>}
        />
        <div className="p-5">
          {!user?.addresses?.length ? (
            <EmptyState icon={MapPin} title="No addresses yet" description="Add a delivery address to speed up checkout." action={<Button size="sm" icon={Plus} onClick={openAdd}>Add address</Button>} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {user.addresses.map((a) => (
                <div key={a._id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                      <MapPin size={15} className="text-brand-500" /> {a.label}
                    </span>
                    {a.isDefault ? <Badge variant="success">Default</Badge> : null}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
                    {a.city}, {a.state} {a.postalCode}<br />
                    {a.country}{a.phone ? ` · ${a.phone}` : ''}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(a)}>Edit</Button>
                    <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" icon={Trash2} onClick={() => setConfirmDel(a)}>Remove</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Modal
        open={addrOpen}
        onClose={() => setAddrOpen(false)}
        title={editing ? 'Edit address' : 'Add address'}
        footer={<><Button variant="secondary" onClick={() => setAddrOpen(false)}>Cancel</Button><Button onClick={saveAddress}>{editing ? 'Update' : 'Add'}</Button></>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Label" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} />
          <Input label="Phone" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} />
          <Input label="Address line 1" className="sm:col-span-2" value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} />
          <Input label="Address line 2" className="sm:col-span-2" value={addrForm.line2} onChange={(e) => setAddrForm({ ...addrForm, line2: e.target.value })} />
          <Input label="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} />
          <Input label="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} />
          <Input label="Postal code" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} />
          <Input label="Country" value={addrForm.country} onChange={(e) => setAddrForm({ ...addrForm, country: e.target.value })} />
        </div>
        <label className="mt-4 inline-flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} className="rounded" />
          Set as default address
        </label>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDel)}
        onClose={() => setConfirmDel(null)}
        onConfirm={deleteAddress}
        title="Remove address?"
        message="This address will be permanently removed from your account."
        confirmLabel="Remove"
      />
    </div>
  );
}
