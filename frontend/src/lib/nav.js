import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingBag,
  Undo2,
  Star,
  Heart,
  Sparkles,
  Bell,
  User,
  Users,
  BarChart3,
  Boxes,
  Ticket,
  Home,
  Compass,
  Wallet,
  ShoppingCart,
} from 'lucide-react';
import { ROLES } from './constants.js';

export const NAV_GROUPS = {
  [ROLES.CUSTOMER]: [
    {
      heading: 'Discover',
      items: [
        { label: 'Home', to: '/customer/home', icon: Home },
        { label: 'Catalog', to: '/customer/catalog', icon: Compass },
        { label: 'Shops', to: '/customer/shops', icon: Store },
        { label: 'Assistant', to: '/customer/ai', icon: Sparkles },
      ],
    },
    {
      heading: 'Activity',
      items: [
        { label: 'Orders', to: '/customer/orders', icon: ShoppingBag },
        { label: 'Cart', to: '/customer/cart', icon: ShoppingCart },
        { label: 'Wishlist', to: '/customer/wishlist', icon: Heart },
        { label: 'Returns', to: '/customer/returns', icon: Undo2 },
        { label: 'Reviews', to: '/customer/reviews', icon: Star },
        { label: 'Rewards', to: '/customer/loyalty', icon: Ticket },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Notifications', to: '/customer/notifications', icon: Bell },
        { label: 'Profile', to: '/customer/profile', icon: User },
      ],
    },
  ],
  [ROLES.SHOP_OWNER]: [
    {
      heading: 'Storefront',
      items: [
        { label: 'Dashboard', to: '/shop/dashboard', icon: LayoutDashboard },
        { label: 'My Shop', to: '/shop/shop', icon: Store },
        { label: 'Products', to: '/shop/products', icon: Package },
        { label: 'Inventory', to: '/shop/inventory', icon: Boxes },
      ],
    },
    {
      heading: 'Operations',
      items: [
        { label: 'Orders', to: '/shop/orders', icon: ShoppingBag },
        { label: 'Returns', to: '/shop/returns', icon: Undo2 },
        { label: 'Reviews', to: '/shop/reviews', icon: Star },
        { label: 'Insights', to: '/shop/ai', icon: Sparkles },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Notifications', to: '/shop/notifications', icon: Bell },
        { label: 'Profile', to: '/shop/profile', icon: User },
      ],
    },
  ],
  [ROLES.ADMIN]: [
    {
      heading: 'Overview',
      items: [
        { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
        { label: 'Insights', to: '/admin/ai', icon: Sparkles },
      ],
    },
    {
      heading: 'Mall Operations',
      items: [
        { label: 'Shops', to: '/admin/shops', icon: Store },
        { label: 'Products', to: '/admin/products', icon: Package },
        { label: 'Orders', to: '/admin/orders', icon: ShoppingBag },
        { label: 'Returns', to: '/admin/returns', icon: Undo2 },
        { label: 'Customers', to: '/admin/customers', icon: Users },
        { label: 'Payments', to: '/admin/payments', icon: Wallet },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Notifications', to: '/admin/notifications', icon: Bell },
        { label: 'Profile', to: '/admin/profile', icon: User },
      ],
    },
  ],
};

export const NAV = Object.fromEntries(
  Object.entries(NAV_GROUPS).map(([role, groups]) => [role, groups.flatMap((g) => g.items)])
);

export const roleHome = (role) => {
  if (role === ROLES.ADMIN) return '/admin/dashboard';
  if (role === ROLES.SHOP_OWNER) return '/shop/dashboard';
  if (role === ROLES.CUSTOMER) return '/customer/home';
  return '/login';
};
