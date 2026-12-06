
"use client";

import { useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import Menu from "./Menu";
import { ShoppingCart, Menu as MenuIcon, X } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";

export default function Navbar() {
  const { cartCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="relative w-full bg-[#067627]">

      {/* Main Navbar */}
      <div className="relative mx-auto flex w-full items-center justify-between gap-2 px-3 py-2 sm:container sm:px-4 sm:py-3">

        {/* Mobile Menu Button - Left */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="flex shrink-0 items-center justify-center rounded-md p-1 text-white hover:bg-[#055d20] md:hidden"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          {mobileMenuOpen ? <X size={26} /> : <MenuIcon size={26} />}
        </button>

        {/* Desktop Logo - Left */}
        <div className="hidden shrink-0 md:block">
          <Logo />
        </div>

        {/* Desktop Menu - Center */}
        <div className="hidden pl-20 md:block">
          <Menu />
        </div>

        {/* Mobile Logo - Center */}
        <div className="absolute left-1/2 -translate-x-1/2 md:hidden">
          <Logo />
        </div>

        {/* Shopping Cart - Right */}
        <Link
          href="/cart"
          className="relative ml-auto flex shrink-0 items-center gap-1 text-white transition hover:text-yellow-300"
          aria-label={`Shopping cart with ${cartCount} items`}
        >
          <ShoppingCart size={22} />
          <span className="text-sm font-semibold sm:text-lg">Cart</span>

          {cartCount > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
              {cartCount}
            </span>
          )}
        </Link>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-white/20 px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-4 py-3 text-sm font-medium text-white hover:bg-[#055d20]"
            >
              All Products
            </Link>

            <Link
              href="/workshops"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-4 py-3 text-sm font-medium text-white hover:bg-[#055d20]"
            >
              Workshops
            </Link>

            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-4 py-3 text-sm font-medium text-white hover:bg-[#055d20]"
            >
              Contact Us
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
