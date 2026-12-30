"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProduct, updateProduct } from "@/lib/sellerActions";

type Category = { id: string; name: string };
type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  featured: boolean;
  categoryId: string;
  images: string;
};

const inputCls =
  "w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f1a16] px-3 py-2 text-sm dark:text-gray-100";

export default function ProductForm({
  categories,
  product,
}: {
  categories: Category[];
  product?: Product;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  let currentImage = "";
  if (product) {
    try {
      const parsed = JSON.parse(product.images) as string[];
      currentImage = parsed[0] ?? "";
    } catch {
      currentImage = "";
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const res = product
      ? await updateProduct(product.id, formData)
      : await createProduct(formData);
    setBusy(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    router.push("/seller");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 max-w-2xl">
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}
      <div>
        <label htmlFor="name" className="block text-sm font-medium mb-1">Name</label>
        <input id="name" name="name" required defaultValue={product?.name ?? ""} className={inputCls} />
      </div>
      <div>
        <label htmlFor="description" className="block text-sm font-medium mb-1">Description</label>
        <textarea id="description" name="description" required rows={3} defaultValue={product?.description ?? ""} className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="price" className="block text-sm font-medium mb-1">Price (NPR)</label>
          <input id="price" name="price" type="number" min="1" step="0.01" required defaultValue={product?.price ?? ""} className={inputCls} />
        </div>
        <div>
          <label htmlFor="stock" className="block text-sm font-medium mb-1">Stock</label>
          <input id="stock" name="stock" type="number" min="0" step="1" required defaultValue={product?.stock ?? 0} className={inputCls} />
        </div>
      </div>
      <div>
        <label htmlFor="categoryId" className="block text-sm font-medium mb-1">Category</label>
        <select id="categoryId" name="categoryId" required defaultValue={product?.categoryId ?? ""} className={inputCls}>
          <option value="" disabled>Pick a category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="imageUrl" className="block text-sm font-medium mb-1">
          Image path or URL <span className="text-gray-400">(leave blank for the placeholder photo)</span>
        </label>
        <input id="imageUrl" name="imageUrl" placeholder="/images/eco.jpg" defaultValue={currentImage} className={inputCls} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} className="h-4 w-4" />
        Featured on the home page
      </label>
      <button
        type="submit"
        disabled={busy}
        className="px-5 py-2.5 rounded-xl bg-[#1b4d3e] text-white text-sm font-medium hover:bg-[#143d30] disabled:opacity-60"
      >
        {busy ? "Saving..." : product ? "Save changes" : "Add product"}
      </button>
    </form>
  );
}
