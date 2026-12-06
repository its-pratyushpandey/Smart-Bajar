import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'sm_cart';

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => String(i.product._id) === String(product._id));
      if (existing) {
        const max = product.stock ?? existing.product.stock;
        const nextQty = Math.min(existing.quantity + quantity, max || existing.quantity + quantity);
        return prev.map((i) =>
          String(i.product._id) === String(product._id) ? { ...i, product, quantity: nextQty } : i
        );
      }
      return [...prev, { product, quantity: Math.min(quantity, product.stock || quantity) }];
    });
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    setItems((prev) =>
      prev
        .map((i) => (String(i.product._id) === String(productId) ? { ...i, quantity: Math.max(0, quantity) } : i))
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => String(i.product._id) !== String(productId)));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, i) => sum + (i.product.price || 0) * i.quantity, 0);
    const mrpTotal = items.reduce(
      (sum, i) => sum + ((i.product.mrp && i.product.mrp > i.product.price ? i.product.mrp : i.product.price)) * i.quantity,
      0
    );
    const savings = mrpTotal - subtotal;
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      mrpTotal: Math.round(mrpTotal * 100) / 100,
      savings: Math.round(savings * 100) / 100,
      count,
      lines: items.length,
    };
  }, [items]);

  const value = useMemo(
    () => ({ items, totals, addItem, updateQuantity, removeItem, clearCart }),
    [items, totals, addItem, updateQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};

export default CartContext;
