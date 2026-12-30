import { prisma } from "@/lib/prisma";
import Link from "next/link";
import CategoryForm from "./CategoryForm";
import DeleteProductButton from "./DeleteProductButton";

export default async function SellerPage() {
  const [products, categories, orderCount, pendingCount, revenuePaid] = await Promise.all([
    prisma.product.findMany({
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.order.aggregate({
      where: { status: { in: ["paid", "shipped", "delivered"] } },
      _sum: { total: true },
    }),
  ]);

  const revenue = revenuePaid._sum.total ?? 0;

  return (
    <div className="space-y-10">
      <section aria-label="Key numbers" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0f1a16] p-5">
          <p className="text-sm text-gray-500">Total orders</p>
          <p className="mt-1 text-2xl font-semibold">{orderCount}</p>
          <p className="text-sm text-gray-500">{pendingCount} pending</p>
        </div>
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0f1a16] p-5">
          <p className="text-sm text-gray-500">Revenue from paid orders</p>
          <p className="mt-1 text-2xl font-semibold">Rs. {revenue.toFixed(2)}</p>
          <p className="text-sm text-gray-500">Paid, shipped, or delivered only</p>
        </div>
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0f1a16] p-5">
          <p className="text-sm text-gray-500">Products</p>
          <p className="mt-1 text-2xl font-semibold">{products.length}</p>
          <Link href="/seller/orders" className="text-sm text-[#1b4d3e] dark:text-[#4caf7a] hover:underline">
            View all orders
          </Link>
        </div>
      </section>

      <section aria-label="Add a product">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Products</h2>
          <Link
            href="/seller/products/new"
            className="px-4 py-2 rounded-xl bg-[#1b4d3e] text-white text-sm font-medium hover:bg-[#143d30]"
          >
            + Add product
          </Link>
        </div>
        <div className="mt-4 divide-y divide-gray-100 dark:divide-gray-800 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0f1a16]">
          {products.length === 0 && (
            <p className="p-5 text-sm text-gray-500">No products yet. Add the first one.</p>
          )}
          {products.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="flex-1 min-w-[180px]">
                <p className="font-medium">{p.name}</p>
                <p className="text-sm text-gray-500">
                  {p.category.name} · Rs. {p.price} · stock {p.stock}
                  {p.featured ? " · featured" : ""}
                  {p.stock === 0 ? " · sold out" : ""}
                </p>
              </div>
              <Link
                href={`/seller/products/${p.id}/edit`}
                className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Edit
              </Link>
              <DeleteProductButton productId={p.id} productName={p.name} />
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Categories">
        <h2 className="text-xl font-semibold">Categories</h2>
        <p className="mt-2 text-sm text-gray-500">
          {categories.map((c) => c.name).join(", ")}
        </p>
        <div className="mt-4">
          <CategoryForm />
        </div>
      </section>
    </div>
  );
}
