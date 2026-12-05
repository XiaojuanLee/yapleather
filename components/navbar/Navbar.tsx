
"use client";

import Link from "next/link";
import Logo from "./Logo";
import Menu from "./Menu";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";

export default function Navbar() {
    const { cartCount } = useCart();

    return (
        <nav className="bg-[#067627] w-full">
            <div className="container mx-auto flex flex-row items-center justify-between gap-6 py-3 px-4">

                {/* Logo and Menu */}
                <div className="flex flex-row items-center gap-10 shrink-0">
                    <Logo />
                    <Menu />
                </div>

                {/* Shopping Cart - Right Side */}
                <Link
                    href="/cart"
                    className="relative flex items-center gap-2 text-white hover:text-yellow-300 transition shrink-0 ml-auto"
                    aria-label={`Shopping cart with ${cartCount} items`}
                >
                    <ShoppingCart size={26} />

                    <span className="font-semibold">
                        Cart
                    </span>

                    {cartCount > 0 && (
                        <span className="absolute -top-3 -right-3 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
                            {cartCount}
                        </span>
                    )}
                </Link>

            </div>
        </nav>
    );
}
