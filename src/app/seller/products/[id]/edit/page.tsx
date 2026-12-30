import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ProductForm from "../../../ProductForm";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!product) notFound();
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Edit {product.name}</h2>
      <ProductForm
        categories={categories}
        product={{
          id: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          stock: product.stock,
          featured: product.featured,
          categoryId: product.categoryId,
          images: product.images,
        }}
      />
    </div>
  );
}
