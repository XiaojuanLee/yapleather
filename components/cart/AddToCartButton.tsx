"use client";

import { useState } from "react";
import { useCart } from "./CartProvider";

type AddToCartButtonProps = {
  id: string;
  name: string;
  price: number;
  image: string;
};

export default function AddToCartButton({
  id,
  name,
  price,
  image,
}: AddToCartButtonProps) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  function handleAddToCart() {
    addToCart({
      id,
      name,
      price,
      image,
    });

    setAdded(true);

    setTimeout(() => {
      setAdded(false);
    }, 2000);
  }

  return (
    <button
      type="button"
      onClick={handleAddToCart}
      className="mt-6 w-full rounded-md bg-[#33251d] px-6 py-3 font-semibold text-white transition hover:bg-[#9b7048]"
    >
      {added ? "Added to Cart ✓" : "Add to Cart"}
    </button>
  );
}