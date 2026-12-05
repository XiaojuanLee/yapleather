
"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";

type WorkshopSession = {
  id: string;
  scheduledDate: string | Date;
  capacity: number;
  bookedSeats: number;
  isActive: boolean;
  venueName?: string;
  addressLine1?: string;
  addressLine2?: string | null;
  city?: string;
  province?: string;
  postalCode?: string;
  country?: string;
};

type Props = {
  workshopId: string;
  workshopName: string;
  price: number;
  image: string;
  session: WorkshopSession;
};

export default function BookNowButton({
  workshopId,
  workshopName,
  price,
  image,
  session,
}: Props) {
  const { addToCart } = useCart();
  const [message, setMessage] = useState("");


  const remainingSeats = Math.max(
    session.capacity - session.bookedSeats,
    0
  );

  const address = [
    session.addressLine1,
    session.addressLine2,
    session.city,
    session.province,
    session.postalCode,
    session.country,
  ]
    .filter(Boolean)
    .join(", ");

  const isAvailable =
    session.isActive &&
    remainingSeats > 0 &&
    new Date(session.scheduledDate).getTime() > Date.now();

  function handleAddToCart() {
    if (!isAvailable) return;

    addToCart({
      itemType: "WORKSHOP",
      workshopId,
      sessionId: session.id,
      name: workshopName,
      price,
      image,
      sessionDate: new Date(
        session.scheduledDate
      ).toISOString(),
      venueName: session.venueName ?? "",
      address,
    });

    setMessage("Added to cart successfully!");
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={!isAvailable}
        className="rounded-md bg-[#33251d] px-7 py-3 font-semibold text-white transition hover:bg-[#59402f] disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        {isAvailable ? "Add to Cart" : "Fully Booked"}
      </button>

      {message && (
        <p className="mt-3 text-sm text-green-700" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
