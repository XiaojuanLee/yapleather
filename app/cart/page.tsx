
"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/cart/CartProvider";
import { formatCurrency } from "@/utils/format";

export default function CartPage() {
  const {
    items,
    removeFromCart,
    updateQuantity,
    cartTotal,
  } = useCart();

  return (
    <main className="min-h-screen bg-[#faf8f4] px-6 py-12">
      <div className="mx-auto max-w-5xl">

        <h1 className="mb-8 text-3xl font-bold text-[#33251d]">
          Shopping Cart
        </h1>

        {items.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <h2 className="mb-3 text-xl font-semibold">
              Your cart is empty
            </h2>

            <p className="mb-6 text-gray-500">
              Explore our workshops and find something you love.
            </p>

            <Link
              href="/workshops"
              className="inline-block rounded-md bg-[#33251d] px-6 py-3 text-white hover:bg-[#9b7048]"
            >
              Browse Workshops
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-[1fr_320px]">

            {/* Cart Items */}
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-5 rounded-xl bg-white p-5 shadow-sm sm:flex-row"
                >
                  <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-lg sm:w-36">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="144px"
                      className="object-cover"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-[#33251d]">
                        {item.name}
                      </h2>

                      <p className="mt-2 text-[#9b7048]">
                        
                        {formatCurrency(item.price)} / each
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() =>
                            updateQuantity(
                              item.id,
                              item.quantity - 1
                            )
                          }
                          disabled={item.quantity <= 1}
                          className="h-8 w-8 rounded border disabled:opacity-30"
                        >
                          -
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          onClick={() =>
                            updateQuantity(
                              item.id,
                              item.quantity + 1
                            )
                          }
                          className="h-8 w-8 rounded border"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-sm text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="font-bold sm:text-right">
                    {formatCurrency(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold">
                Order Summary
              </h2>


              <div className="flex justify-between border-t pt-4">
                <span className="font-bold">Subtotal</span>

                <span className="text-xl font-bold text-[#9b7048]">
                  {formatCurrency(cartTotal)}
                </span>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                Applicable taxes will be calculated at checkout.
              </p>

              <Link
                href="/checkout"
                className="mt-6 block rounded-md bg-[#33251d] py-3 text-center font-semibold text-white hover:bg-[#9b7048]"
              >
                Proceed to Checkout
              </Link>

              <Link
                href="/workshops"
                className="mt-4 block text-center text-sm text-gray-500 hover:underline"
              >
                Continue Shopping
              </Link>
            </aside>

          </div>
        )}
      </div>
    </main>
  );
}
