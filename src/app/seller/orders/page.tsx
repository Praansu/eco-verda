import { prisma } from "@/lib/prisma";
import OrderStatusForm from "../OrderStatusForm";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  shipped: "bg-blue-100 text-blue-800",
  delivered: "bg-gray-100 text-gray-800",
  cancelled: "bg-red-100 text-red-800",
};

export default async function SellerOrdersPage() {
  const orders = await prisma.order.findMany({
    include: {
      user: { select: { name: true, email: true } },
      items: { include: { product: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">All orders</h2>
      <p className="text-sm text-gray-500 mb-6">
        Latest {orders.length} orders. Changing status here is a manual seller action;
        payment webhooks still update paid orders automatically.
      </p>
      {orders.length === 0 && (
        <p className="text-sm text-gray-500">No orders yet.</p>
      )}
      <div className="space-y-4">
        {orders.map((o) => (
          <div
            key={o.id}
            className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0f1a16] p-5"
          >
            <div className="flex flex-wrap items-center gap-3 justify-between">
              <div>
                <p className="font-medium">Order #{o.id.slice(0, 8)}</p>
                <p className="text-sm text-gray-500">
                  {o.user.name ?? o.user.email} · {o.createdAt.toLocaleString()}
                </p>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[o.status] ?? "bg-gray-100 text-gray-800"}`}>
                {o.status}
              </span>
            </div>
            <ul className="mt-3 text-sm text-gray-600 dark:text-gray-400 space-y-1">
              {o.items.map((it) => (
                <li key={it.id}>
                  {it.product.name} × {it.quantity} — Rs. {(it.price * it.quantity).toFixed(2)}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm">
              Total <span className="font-semibold">Rs. {o.total.toFixed(2)}</span>
              {o.address ? <span className="text-gray-500"> · {o.address}</span> : null}
            </p>
            <div className="mt-3">
              <OrderStatusForm orderId={o.id} status={o.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
