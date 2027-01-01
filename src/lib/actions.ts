"use server";

import { auth } from "./auth";
import { prisma } from "./prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

export async function registerUser(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!name || !email || !password) {
    return { error: "All fields are required" };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Email already registered" };
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: { name, email, hashedPassword },
  });

  return { success: true };
}

export async function addToCart(productId: string, quantity: number = 1) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Please sign in to add items to cart" };
  }

  const existing = await prisma.cartItem.findUnique({
    where: {
      userId_productId: {
        userId: session.user.id,
        productId,
      },
    },
  });

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + quantity },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        userId: session.user.id,
        productId,
        quantity,
      },
    });
  }

  revalidatePath("/cart");
  revalidatePath("/products");
  return { success: true };
}

export async function updateCartItem(itemId: string, quantity: number) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };

  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
  } else {
    await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });
  }

  revalidatePath("/cart");
  return { success: true };
}

export async function removeCartItem(itemId: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };

  await prisma.cartItem.delete({ where: { id: itemId } });
  revalidatePath("/cart");
  return { success: true };
}

export async function subscribeNewsletter(formData: FormData) {
  const email = formData.get("email") as string;
  if (!email) return { error: "Email is required" };

  const existing = await prisma.newsletter.findUnique({ where: { email } });
  if (existing) return { error: "Already subscribed" };

  await prisma.newsletter.create({ data: { email } });
  return { success: true };
}

export async function submitReview(productId: string, rating: number, comment: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Please sign in to write a review" };
  }

  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { error: "Please choose a rating from 1 to 5 stars" };
  }

  const text = (comment ?? "").trim();
  if (!text) {
    return { error: "Please write a short review" };
  }
  if (text.length > 1000) {
    return { error: "Review is too long (1000 characters max)" };
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (!product) {
    return { error: "Product not found" };
  }

  // One review per user per product (unique constraint in the schema):
  // submitting again updates the existing review instead of stacking.
  await prisma.review.upsert({
    where: {
      userId_productId: { userId: session.user.id, productId },
    },
    create: { userId: session.user.id, productId, rating: stars, comment: text },
    update: { rating: stars, comment: text },
  });

  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");
  return { success: true };
}

export async function deleteReview(productId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Please sign in first" };
  }

  await prisma.review.deleteMany({
    where: { userId: session.user.id, productId },
  });

  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");
  return { success: true };
}

export async function submitContact(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const message = formData.get("message") as string;

  if (!name || !email || !message) {
    return { error: "All fields are required" };
  }

  await prisma.contact.create({ data: { name, email, message } });
  return { success: true };
}
