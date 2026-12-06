
import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="flex items-center">
      {/* Mobile Logo */}
      <img
        src="/images/logo-yap.png"
        alt="YAPLEATHER"
        className="h-6 w-auto object-contain sm:h-8 md:hidden"
      />

      {/* Desktop Logo */}
      <img
        src="/images/logo-yap.png"
        alt="YAPLEATHER"
        className="hidden h-14 w-auto object-contain md:block"
      />
    </Link>
  );
}
