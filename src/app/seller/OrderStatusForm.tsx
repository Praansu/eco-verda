"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatus } from "@/lib/sellerActions";

const STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"] as const;

export default function OrderStatusForm({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await updateOrderStatus(orderId, new FormData(e.currentTarget));
    setBusy(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex items-center gap-2">
      <label className="sr-only" htmlFor={`status-${orderId}`}>Order status</label>
      <select
        id={`status-${orderId}`}
        name="status"
        defaultValue={status}
        className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f1a16] px-2 py-1.5 text-sm dark:text-gray-100"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button
        type="submit"
        disabled={busy}
        className="px-3 py-1.5 rounded-xl bg-[#1b4d3e] text-white text-sm font-medium hover:bg-[#143d30] disabled:opacity-60"
      >
        {busy ? "..." : "Update"}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</span>
      )}
    </form>
  );
}
