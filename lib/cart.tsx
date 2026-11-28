"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartItem = {
  id: string;
  productSlug: string;
  productName: string;
  sku: string;
  colour: string;
  configSummary: string;
  unitPrice: number;
  qty: number;
  logoName?: string;
  /** Delivery option chosen for this line (v5). */
  deliveryOptionId?: string;
  deliveryLabel?: string;
  deliveryDays?: number;
  deliveryExtra?: number;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  /** Delivery extra charge for the whole order (v5): charged ONCE, using the
   * fastest (highest-charge) option among the lines — not once per line. */
  deliveryExtra: number;
  /** The delivery option that governs the order (fastest selected line). */
  deliveryOption: {
    id: string;
    label: string;
    days: number;
    extraCharge: number;
  } | null;
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (id: string) => void;
  updateQty: (id: string, qty: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "brandforge-cart-v1";

function loadCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    // corrupted cart: start empty
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  // Lazy initialiser reads localStorage once on the client; on the server it is empty.
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((s, i) => s + i.qty, 0);
    const subtotal = items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    // Delivery extra is charged once per order, governed by the fastest
    // (highest-charge) option among the lines. Lines without an option
    // (old carts) count as the free default.
    let deliveryOption: CartContextValue["deliveryOption"] = null;
    for (const i of items) {
      const extra = i.deliveryExtra ?? 0;
      if (!deliveryOption || extra > deliveryOption.extraCharge) {
        deliveryOption = {
          id: i.deliveryOptionId ?? "standard-10",
          label: i.deliveryLabel ?? "Standard",
          days: i.deliveryDays ?? 10,
          extraCharge: extra,
        };
      }
    }
    const deliveryExtra = deliveryOption ? deliveryOption.extraCharge : 0;
    return {
      items,
      count,
      subtotal,
      deliveryExtra,
      deliveryOption,
      addItem: (item) => {
        const id = `${item.productSlug}::${item.configSummary}::${item.unitPrice}::${item.deliveryOptionId ?? ""}`;
        setItems((prev) => {
          const existing = prev.find((p) => p.id === id);
          if (existing) {
            return prev.map((p) =>
              p.id === id ? { ...p, qty: p.qty + item.qty } : p,
            );
          }
          return [...prev, { ...item, id }];
        });
      },
      removeItem: (id) => setItems((prev) => prev.filter((p) => p.id !== id)),
      updateQty: (id, qty) =>
        setItems((prev) =>
          qty <= 0
            ? prev.filter((p) => p.id !== id)
            : prev.map((p) => (p.id === id ? { ...p, qty } : p)),
        ),
      clear: () => setItems([]),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
