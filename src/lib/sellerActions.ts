"use server";

import { auth } from "./auth";
import { prisma } from "./prisma";
import { revalidatePath } from "next/cache";

const ORDER_STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"] as const;

async function assertAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id as string },
    select: { role: true },
  });
  return user?.role === "admin" ? user : null;
}

function parseProduct(formData: FormData) {
  const name = (formData.get("name") as string | null)?.trim() ?? "";
  const description = (formData.get("description") as string | null)?.trim() ?? "";
  const price = Number(formData.get("price"));
  const stock = Number(formData.get("stock"));
  const categoryId = (formData.get("categoryId") as string | null) ?? "";
  const imageUrl = (formData.get("imageUrl") as string | null)?.trim() ?? "";
  const featured = formData.get("featured") === "on";
  return { name, description, price, stock, categoryId, imageUrl, featured };
}

function validate(p: ReturnType<typeof parseProduct>) {
  if (!p.name) return "Product name is required";
  if (!p.description) return "Description is required";
  if (!Number.isFinite(p.price) || p.price <= 0) return "Price must be above zero";
  if (!Number.isInteger(p.stock) || p.stock < 0) return "Stock must be a whole number, zero or more";
  if (!p.categoryId) return "Pick a category";
  if (p.imageUrl && !p.imageUrl.startsWith("/images/") && !p.imageUrl.startsWith("http")) {
    return "Image must be a path starting with /images/ or a full http(s) URL";
  }
  return null;
}

export async function createProduct(formData: FormData) {
  if (!(await assertAdmin())) return { error: "Admins only" };
  const p = parseProduct(formData);
  const err = validate(p);
  if (err) return { error: err };
  const category = await prisma.category.findUnique({ where: { id: p.categoryId } });
  if (!category) return { error: "That category does not exist" };
  await prisma.product.create({
    data: {
      name: p.name,
      description: p.description,
      price: p.price,
      stock: p.stock,
      featured: p.featured,
      categoryId: p.categoryId,
      images: JSON.stringify([p.imageUrl || "/images/eco.jpg"]),
    },
  });
  revalidatePath("/seller");
  revalidatePath("/products");
  revalidatePath("/");
  return { success: true };
}

export async function updateProduct(productId: string, formData: FormData) {
  if (!(await assertAdmin())) return { error: "Admins only" };
  const current = await prisma.product.findUnique({ where: { id: productId } });
  if (!current) return { error: "Product not found" };
  const p = parseProduct(formData);
  const err = validate(p);
  if (err) return { error: err };
  const category = await prisma.category.findUnique({ where: { id: p.categoryId } });
  if (!category) return { error: "That category does not exist" };
  await prisma.product.update({
    where: { id: productId },
    data: {
      name: p.name,
      description: p.description,
      price: p.price,
      stock: p.stock,
      featured: p.featured,
      categoryId: p.categoryId,
      images: JSON.stringify([p.imageUrl || "/images/eco.jpg"]),
    },
  });
  revalidatePath("/seller");
  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  revalidatePath("/");
  return { success: true };
}

export async function createCategory(formData: FormData) {
  if (!(await assertAdmin())) return { error: "Admins only" };
  const name = (formData.get("name") as string | null)?.trim() ?? "";
  if (!name) return { error: "Category name is required" };
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) return { error: "Category name needs at least one letter or number" };
  const existing = await prisma.category.findFirst({ where: { OR: [{ name }, { slug }] } });
  if (existing) return { error: "A category with that name already exists" };
  await prisma.category.create({ data: { name, slug } });
  revalidatePath("/seller");
  revalidatePath("/products");
  return { success: true };
}

export async function updateOrderStatus(orderId: string, formData: FormData) {
  if (!(await assertAdmin())) return { error: "Admins only" };
  const status = (formData.get("status") as string | null) ?? "";
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) {
    return { error: "Unknown order status" };
  }
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { error: "Order not found" };
  await prisma.order.update({ where: { id: orderId }, data: { status } });
  revalidatePath("/seller/orders");
  revalidatePath("/seller");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  return { success: true };
}

export async function deleteProduct(productId: string) {
  if (!(await assertAdmin())) return { error: "Admins only" };
  const inUse = await prisma.orderItem.count({ where: { productId } });
  if (inUse > 0) {
    return { error: "This product is on existing orders, so it cannot be deleted. Set its stock to zero instead." };
  }
  await prisma.product.delete({ where: { id: productId } });
  revalidatePath("/seller");
  revalidatePath("/products");
  revalidatePath("/");
  return { success: true };
}
