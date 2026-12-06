export const ROLES = {
  ADMIN: 'admin',
  SHOP_OWNER: 'shop_owner',
  CUSTOMER: 'customer',
};

export const ROLE_LABELS = {
  admin: 'Mall Administrator',
  shop_owner: 'Shop Owner',
  customer: 'Customer',
};

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Credit / Debit Card' },
  { value: 'upi', label: 'UPI' },
  { value: 'net_banking', label: 'Net Banking' },
  { value: 'wallet', label: 'Wallet' },
];

export const RETURN_REASONS = [
  'Damaged / defective item',
  'Wrong item delivered',
  'Item does not match description',
  'Size / fit issue',
  'Changed my mind',
  'Better price elsewhere',
  'Late delivery',
  'Other',
];

export const RETURN_STATUSES = ['requested', 'approved', 'rejected', 'picked_up', 'refund_initiated', 'refunded', 'completed'];
