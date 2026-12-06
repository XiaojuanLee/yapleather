
"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";
import { formatCurrency } from "@/utils/format";

type CheckoutForm = {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
};

export default function CheckoutPage() {
  const { items, cartTotal, clearCart } = useCart();

  const [form, setForm] = useState<CheckoutForm>({
    fullName: "",
    email: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    province: "",
    postalCode: "",
    country: "Canada",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleCheckout(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/square/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,

          items: items.map((item) => {
            if (item.itemType === "WORKSHOP") {
              return {
                id: item.id,
                itemType: "WORKSHOP",
                workshopId: item.workshopId,
                sessionId: item.sessionId,
                quantity: item.quantity,
              };
            }

            return {
              id: item.id,
              itemType: "PRODUCT",
              quantity: item.quantity,
            };
          }),
        }),
      });

      const rawResponse = await response.text();

      let result;

      try {
        result = JSON.parse(rawResponse);
      } catch {
        console.error("Checkout API returned non-JSON:", {
          status: response.status,
          response: rawResponse,
        });

        throw new Error(
          `Checkout API error (${response.status}). Please check the server terminal.`
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to create checkout."
        );
      }

      if (!result.url) {
        throw new Error("Payment URL was not returned.");
      }

      // Clear cart only after successful payment link creation.
      clearCart();

      // Redirect customer to Square Checkout.
      window.location.assign(result.url);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );

      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <section className="container mx-auto px-4 py-20 text-center">
        <h1 className="mb-4 text-3xl font-bold">
          Your cart is empty
        </h1>

        <p className="mb-6 text-gray-600">
          Please add products or workshops before checkout.
        </p>

        <Link
          href="/workshops"
          className="inline-block rounded-md bg-[#33251d] px-6 py-3 text-white hover:bg-[#9b7048]"
        >
          Browse Workshops
        </Link>
      </section>
    );
  }

  return (
    <section className="container mx-auto px-4 py-12">
      <h1 className="mb-8 text-3xl font-bold">
        Checkout
      </h1>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">

        {/* Customer Information */}
        <div>
          <h2 className="mb-6 text-xl font-semibold">
            Customer Information
          </h2>

          <form
            onSubmit={handleCheckout}
            className="space-y-4"
          >
            <input
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Full Name"
              required
              autoComplete="name"
              className="w-full rounded-md border p-3"
            />

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Email Address"
              required
              autoComplete="email"
              className="w-full rounded-md border p-3"
            />

            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Phone Number"
              required
              autoComplete="tel"
              className="w-full rounded-md border p-3"
            />

            <h3 className="pt-4 font-semibold">
              Shipping / Billing Address
            </h3>

            <input
              name="addressLine1"
              value={form.addressLine1}
              onChange={handleChange}
              placeholder="Address Line 1"
              required
              autoComplete="address-line1"
              className="w-full rounded-md border p-3"
            />

            <input
              name="addressLine2"
              value={form.addressLine2}
              onChange={handleChange}
              placeholder="Address Line 2 (Optional)"
              autoComplete="address-line2"
              className="w-full rounded-md border p-3"
            />

            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="City"
              required
              autoComplete="address-level2"
              className="w-full rounded-md border p-3"
            />

            <input
              name="province"
              value={form.province}
              onChange={handleChange}
              placeholder="Province / State"
              required
              autoComplete="address-level1"
              className="w-full rounded-md border p-3"
            />

            <input
              name="postalCode"
              value={form.postalCode}
              onChange={handleChange}
              placeholder="Postal Code"
              required
              autoComplete="postal-code"
              className="w-full rounded-md border p-3"
            />

            <input
              name="country"
              value={form.country}
              onChange={handleChange}
              placeholder="Country"
              required
              autoComplete="country-name"
              className="w-full rounded-md border p-3"
            />

            {error && (
              <div
                role="alert"
                className="rounded-md bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#33251d] px-6 py-4 font-semibold text-white transition hover:bg-[#9b7048] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Connecting to Square..."
                : "Continue to Square Payment"}
            </button>

            <p className="text-sm text-gray-500">
              You will be redirected to Square to complete
              your payment securely.
            </p>
          </form>
        </div>

        {/* Order Summary */}
        <div>
          <h2 className="mb-6 text-xl font-semibold">
            Order Summary
          </h2>

          <div className="space-y-4 rounded-lg border p-6">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex justify-between gap-4 border-b pb-4"
              >
                <div>
                  <p className="font-medium">
                    {item.name}
                  </p>

                  {item.itemType === "WORKSHOP" && (
                    <p className="text-sm text-gray-500">
                      Workshop Session
                      {item.sessionDate
                        ? `: ${new Date(item.sessionDate).toLocaleDateString("en-CA")}`
                        : ""}
                    </p>
                  )}

                  <p className="text-sm text-gray-500">
                    Quantity: {item.quantity}
                  </p>
                </div>

                <p className="font-medium">
                  CA$
                  {formatCurrency(item.price * item.quantity)}
                </p>
              </div>
            ))}

            <div className="flex justify-between pt-2 text-lg font-bold">
              <span>Subtotal</span>

              <span>
                {formatCurrency(cartTotal)}
              </span>
            </div>

            <p className="text-sm text-gray-500">
              Taxes and shipping are not included in this
              initial checkout version.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
