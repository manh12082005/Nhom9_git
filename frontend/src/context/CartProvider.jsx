import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthContext";
import { CartContext } from "./CartContext";
import {
  addCartItem,
  confirmCartItemPrice,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from "../services/cartService";

const EMPTY_CART = {
  items: [],
  totalQuantity: 0,
  subtotal: 0,
  total: 0,
  version: 0,
};

const getErrorMessage = (error) =>
  error?.response?.data?.message || "Không thể cập nhật giỏ hàng. Vui lòng thử lại.";

export function CartProvider({ children }) {
  const { user, isLoadingSession } = useAuth();
  const customerId = user?.role === "CUSTOMER" ? String(user.id) : null;
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartOwnerId, setCartOwnerId] = useState(null);
  const [status, setStatus] = useState("idle");
  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const refreshCart = useCallback(async () => {
    if (!customerId) {
      return EMPTY_CART;
    }

    try {
      const currentCart = await fetchCart();
      setCart(currentCart);
      setCartOwnerId(customerId);
      setStatus("loaded");
      setErrorMessage("");
      return currentCart;
    } catch (error) {
      setCartOwnerId(customerId);
      setStatus("error");
      setErrorMessage(getErrorMessage(error));
      throw error;
    }
  }, [customerId]);

  const runMutation = useCallback(async (mutation) => {
    setIsMutating(true);
    setErrorMessage("");

    try {
      const updatedCart = await mutation();
      setCart(updatedCart);
      setCartOwnerId(customerId);
      setStatus("loaded");
      return updatedCart;
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      throw error;
    } finally {
      setIsMutating(false);
    }
  }, [customerId]);

  const addItem = useCallback(
    (payload) => runMutation(() => addCartItem(payload)),
    [runMutation],
  );
  const updateItem = useCallback(
    (productId, payload) => runMutation(() => updateCartItem(productId, payload)),
    [runMutation],
  );
  const removeItem = useCallback(
    (productId, version) =>
      runMutation(() => removeCartItem(productId, version)),
    [runMutation],
  );
  const confirmPrice = useCallback(
    (productId, version) =>
      runMutation(() => confirmCartItemPrice(productId, version)),
    [runMutation],
  );

  useEffect(() => {
    if (isLoadingSession || !customerId) {
      return;
    }

    let cancelled = false;
    const loadCart = async () => {
      try {
        const currentCart = await fetchCart();
        if (cancelled) {
          return;
        }

        setCart(currentCart);
        setCartOwnerId(customerId);
        setStatus("loaded");
        setErrorMessage("");
      } catch (error) {
        if (cancelled) {
          return;
        }

        setCartOwnerId(customerId);
        setStatus("error");
        setErrorMessage(getErrorMessage(error));
      }
    };

    loadCart();
    return () => {
      cancelled = true;
    };
  }, [customerId, isLoadingSession]);

  const ownsCurrentCart = customerId !== null && cartOwnerId === customerId;
  const visibleCart = ownsCurrentCart ? cart : EMPTY_CART;
  const visibleStatus =
    customerId !== null && !ownsCurrentCart ? "loading" : status;
  const visibleErrorMessage = ownsCurrentCart ? errorMessage : "";
  const clearError = useCallback(() => setErrorMessage(""), []);
  const clearCart = useCallback(() => {
    setCart(EMPTY_CART);
    setCartOwnerId(customerId);
    setStatus("loaded");
    setErrorMessage("");
  }, [customerId]);

  const value = useMemo(
    () => ({
      cart: visibleCart,
      status: visibleStatus,
      isMutating,
      errorMessage: visibleErrorMessage,
      refreshCart,
      addItem,
      updateItem,
      removeItem,
      confirmPrice,
      clearError,
      clearCart,
    }),
    [
      addItem,
      clearError,
      clearCart,
      confirmPrice,
      isMutating,
      refreshCart,
      removeItem,
      updateItem,
      visibleCart,
      visibleErrorMessage,
      visibleStatus,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
