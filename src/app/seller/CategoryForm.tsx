"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createCategory } from "@/lib/sellerActions";

export default function CategoryForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createCategory(new FormData(e.currentTarget));
    setBusy(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex items-start gap-3 max-w-md">
      <div className="flex-1">
        <input
          name="name"
          required
          placeholder="New category name"
          aria-label="New category name"
          className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f1a16] px-3 py-2 text-sm dark:text-gray-100"
        />
        {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
      <button
        type="submit"
        disabled={busy}
        className="px-4 py-2 rounded-xl border border-[#1b4d3e] text-[#1b4d3e] text-sm font-medium hover:bg-[#eef5f2] dark:hover:bg-[#1a2b24] disabled:opacity-60"
      >
        {busy ? "Adding..." : "Add category"}
      </button>
    </form>
  );
}
