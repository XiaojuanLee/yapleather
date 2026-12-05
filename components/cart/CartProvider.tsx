
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

export type ProductCartItem = {
  id: string;
  itemType: "PRODUCT";
  name: string;
  price: number;
  image: string;
  quantity: number;
};

export type WorkshopCartItem = {
  id: string;
  itemType: "WORKSHOP";
  workshopId: string;
  sessionId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  sessionDate?: string;
  venueName?: string;
  address?: string;
};

export type CartItem = ProductCartItem | WorkshopCartItem;

type ProductInput = {
  id: string;
  name: string;
  price: number;
  image: string;
  itemType?: "PRODUCT";
};

type WorkshopInput = {
  itemType: "WORKSHOP";
  workshopId: string;
  sessionId: string;
  name: string;
  price: number;
  image: string;
  sessionDate?: string;
  venueName?: string;
  address?: string;
};

type AddToCartInput = ProductInput | WorkshopInput;

type CartContextType = {
  items: CartItem[];
  addToCart: (item: AddToCartInput) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
};

const STORAGE_KEY = "leather-workshop-cart";

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load existing cart and preserve old Product cart items.
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(STORAGE_KEY);

      if (savedCart) {
        const parsed = JSON.parse(savedCart);

        if (Array.isArray(parsed)) {
          const normalized: CartItem[] = parsed.map((item) => ({
            ...item,
            itemType: item.itemType ?? "PRODUCT",
          }));

          setItems(normalized);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }

    setIsLoaded(true);
  }, []);

  // Save cart.
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  }, [items, isLoaded]);

  function addToCart(item: AddToCartInput) {
    setItems((currentItems) => {
      if (item.itemType === "WORKSHOP") {
        // One cart entry per Workshop + Session.
        const cartId = `workshop:${item.workshopId}:${item.sessionId}`;

        const existingItem = currentItems.find(
          (cartItem) => cartItem.id === cartId
        );

        if (existingItem) {
          return currentItems.map((cartItem) =>
            cartItem.id === cartId
              ? { ...cartItem, quantity: cartItem.quantity + 1 }
              : cartItem
          );
        }

        return [
          ...currentItems,
          {
            ...item,
            id: cartId,
            itemType: "WORKSHOP",
            quantity: 1,
          },
        ];
      }

      // Existing Product add-to-cart behavior.
      const existingItem = currentItems.find(
        (cartItem) =>
          cartItem.itemType === "PRODUCT" && cartItem.id === item.id
      );

      if (existingItem) {
        return currentItems.map((cartItem) =>
          cartItem.itemType === "PRODUCT" && cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }

      return [
        ...currentItems,
        {
          id: item.id,
          itemType: "PRODUCT",
          name: item.name,
          price: item.price,
          image: item.image,
          quantity: 1,
        },
      ];
    });
  }

  function removeFromCart(id: string) {
    setItems((currentItems) =>
      currentItems.filter((item) => item.id !== id)
    );
  }

  function updateQuantity(id: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) return;

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id ? { ...item, quantity } : item
      )
    );
  }

  function clearCart() {
    setItems([]);
  }

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
