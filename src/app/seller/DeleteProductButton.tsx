"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteProduct } from "@/lib/sellerActions";

export default function DeleteProductButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onClick() {
    if (!window.confirm(`Delete "${productName}"? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    const res = await deleteProduct(productId);
    setBusy(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className="px-3 py-1.5 rounded-xl text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-60"
      >
        {busy ? "Deleting..." : "Delete"}
      </button>
      {error && (
        <span role="alert" className="max-w-[260px] text-right text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </span>
  );
}
