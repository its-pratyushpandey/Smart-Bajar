import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useApi.js';
import { authService } from '../../lib/services.js';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, SkeletonCard, EmptyState, ErrorState } from '../../components/ui/index.jsx';
import { ProductCard, PageHeader } from '../../components/common/index.jsx';

const Wishlist = () => {
  const toast = useToast();
  const { addItem } = useCart();
  const { data, loading, error, refresh } = useFetch(() => authService.getWishlist(), []);

  const products = data?.data || [];

  const addToCart = (p) => {
    addItem({ ...p, _id: p._id || p.id }, 1);
    toast.success('Added to cart', p.name);
  };

  const remove = async (p) => {
    try {
      await authService.toggleWishlist(p._id || p.id);
      toast.success('Removed from wishlist', p.name);
      refresh();
    } catch (err) {
      toast.error('Could not remove item', err?.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Wishlist" subtitle="Products you have saved for later" icon={Heart} />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !products.length ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save products you love and find them here."
          action={<Link to="/customer/catalog" className="btn-primary">Explore catalog</Link>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCard
              key={p._id || p.id}
              product={p}
              footer={
                <div className="flex items-center gap-2">
                  <Button size="sm" className="flex-1" icon={ShoppingCart} onClick={() => addToCart(p)} disabled={(p.stock ?? 1) <= 0}>
                    Add to cart
                  </Button>
                  <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" icon={Trash2} onClick={() => remove(p)}>
                    Remove
                  </Button>
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
