import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { RequireAuth, GuestOnly } from './components/common/Guards.jsx';
import { ROLES } from './lib/constants.js';
import { useAuth } from './context/AuthContext.jsx';
import { roleHome } from './lib/nav.js';
import { FullScreenLoader } from './components/common/Guards.jsx';

/* Auth */
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import NotFound from './pages/NotFound.jsx';

/* Shared */
import Notifications from './pages/shared/Notifications.jsx';
import Profile from './pages/shared/Profile.jsx';
import AIStudio from './pages/ai/AIStudio.jsx';

/* Customer */
import CustomerHome from './pages/customer/Home.jsx';
import Catalog from './pages/customer/Catalog.jsx';
import ProductDetail from './pages/customer/ProductDetail.jsx';
import Cart from './pages/customer/Cart.jsx';
import Checkout from './pages/customer/Checkout.jsx';
import Orders from './pages/customer/Orders.jsx';
import OrderDetail from './pages/customer/OrderDetail.jsx';
import Returns from './pages/customer/Returns.jsx';
import CustomerReviews from './pages/customer/Reviews.jsx';
import Loyalty from './pages/customer/Loyalty.jsx';
import Wishlist from './pages/customer/Wishlist.jsx';
import Shops from './pages/customer/Shops.jsx';
import ShopDetail from './pages/customer/ShopDetail.jsx';
import Compare from './pages/customer/Compare.jsx';

/* Shop Owner */
import ShopDashboard from './pages/shop/Dashboard.jsx';
import MyShop from './pages/shop/MyShop.jsx';
import ShopProducts from './pages/shop/Products.jsx';
import ShopInventory from './pages/shop/Inventory.jsx';
import ShopOrders from './pages/shop/Orders.jsx';
import ShopReturns from './pages/shop/Returns.jsx';
import ShopReviews from './pages/shop/Reviews.jsx';

/* Admin */
import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminShops from './pages/admin/Shops.jsx';
import AdminProducts from './pages/admin/Products.jsx';
import AdminOrders from './pages/admin/Orders.jsx';
import AdminReturns from './pages/admin/Returns.jsx';
import AdminCustomers from './pages/admin/Customers.jsx';
import AdminReports from './pages/admin/Reports.jsx';
import AdminPayments from './pages/admin/Payments.jsx';

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return <Navigate to={user ? roleHome(user.role) : '/login'} replace />;
};

const App = () => (
  <Routes>
    <Route path="/" element={<RootRedirect />} />
    <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
    <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />

    {/* Customer */}
    <Route
      path="/customer"
      element={
        <RequireAuth roles={[ROLES.CUSTOMER]}>
          <AppLayout />
        </RequireAuth>
      }
    >
      <Route index element={<Navigate to="/customer/home" replace />} />
      <Route path="home" element={<CustomerHome />} />
      <Route path="catalog" element={<Catalog />} />
      <Route path="products/:id" element={<ProductDetail />} />
      <Route path="compare" element={<Compare />} />
      <Route path="cart" element={<Cart />} />
      <Route path="checkout" element={<Checkout />} />
      <Route path="orders" element={<Orders />} />
      <Route path="orders/:id" element={<OrderDetail />} />
      <Route path="returns" element={<Returns />} />
      <Route path="reviews" element={<CustomerReviews />} />
      <Route path="loyalty" element={<Loyalty />} />
      <Route path="wishlist" element={<Wishlist />} />
      <Route path="shops" element={<Shops />} />
      <Route path="shops/:id" element={<ShopDetail />} />
      <Route path="ai" element={<AIStudio />} />
      <Route path="notifications" element={<Notifications />} />
      <Route path="profile" element={<Profile />} />
    </Route>

    {/* Shop Owner */}
    <Route
      path="/shop"
      element={
        <RequireAuth roles={[ROLES.SHOP_OWNER]}>
          <AppLayout />
        </RequireAuth>
      }
    >
      <Route index element={<Navigate to="/shop/dashboard" replace />} />
      <Route path="dashboard" element={<ShopDashboard />} />
      <Route path="shop" element={<MyShop />} />
      <Route path="products" element={<ShopProducts />} />
      <Route path="inventory" element={<ShopInventory />} />
      <Route path="orders" element={<ShopOrders />} />
      <Route path="returns" element={<ShopReturns />} />
      <Route path="reviews" element={<ShopReviews />} />
      <Route path="ai" element={<AIStudio />} />
      <Route path="notifications" element={<Notifications />} />
      <Route path="profile" element={<Profile />} />
    </Route>

    {/* Admin */}
    <Route
      path="/admin"
      element={
        <RequireAuth roles={[ROLES.ADMIN]}>
          <AppLayout />
        </RequireAuth>
      }
    >
      <Route index element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="shops" element={<AdminShops />} />
      <Route path="products" element={<AdminProducts />} />
      <Route path="orders" element={<AdminOrders />} />
      <Route path="returns" element={<AdminReturns />} />
      <Route path="customers" element={<AdminCustomers />} />
      <Route path="reports" element={<AdminReports />} />
      <Route path="payments" element={<AdminPayments />} />
      <Route path="ai" element={<AIStudio />} />
      <Route path="notifications" element={<Notifications />} />
      <Route path="profile" element={<Profile />} />
    </Route>

    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default App;
