import { prisma } from "@/lib/prisma";
import ProductForm from "../../ProductForm";

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Add a product</h2>
      <ProductForm categories={categories} />
    </div>
  );
}
