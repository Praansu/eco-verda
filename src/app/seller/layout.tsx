import { requireAdmin } from "@/lib/admin";
import Link from "next/link";

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-serif font-bold text-[#1b4d3e] dark:text-[#4caf7a]">
        Seller dashboard
      </h1>
      <nav className="mt-4 flex gap-2" aria-label="Seller sections">
        <Link href="/seller" className="px-3 py-1.5 rounded-xl text-sm bg-[#eef5f2] text-[#1b4d3e] dark:bg-[#1a2b24] dark:text-[#4caf7a]">Overview</Link>
        <Link href="/seller/orders" className="px-3 py-1.5 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800">Orders</Link>
      </nav>
      <div className="mt-8">{children}</div>
    </div>
  );
}
