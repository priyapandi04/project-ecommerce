import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { getErrorMessage } from "../lib/api.js";
import { useAuth } from "./AuthContext.jsx";

const CartContext = createContext(null);
const emptyCart = { items: [], itemCount: 0, subtotal: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(emptyCart);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(emptyCart);
      setError("");
      setLoading(false);
      return emptyCart;
    }

    setLoading(true);
    try {
      const response = await api.get("/cart");
      setCart(response.data.data);
      setError("");
      return response.data.data;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart().catch(() => {});
  }, [refreshCart]);

  const runCartRequest = useCallback(async (request) => {
    setError("");
    try {
      const response = await request();
      setCart(response.data.data);
      return response.data.data;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  }, []);

  const addItem = useCallback(
    (productId, quantity = 1) =>
      runCartRequest(() => api.post("/cart/items", { productId, quantity })),
    [runCartRequest],
  );
  const updateItem = useCallback(
    (productId, quantity) =>
      runCartRequest(() => api.patch(`/cart/items/${productId}`, { quantity })),
    [runCartRequest],
  );
  const removeItem = useCallback(
    (productId) => runCartRequest(() => api.delete(`/cart/items/${productId}`)),
    [runCartRequest],
  );
  const clearCart = useCallback(() => {
    setCart(emptyCart);
    setError("");
  }, []);

  const value = useMemo(
    () => ({
      cart,
      loading,
      error,
      refreshCart,
      addItem,
      updateItem,
      removeItem,
      clearCart,
    }),
    [cart, loading, error, refreshCart, addItem, updateItem, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider.");
  return context;
}
