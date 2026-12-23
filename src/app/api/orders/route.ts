import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

/**
 * POST /api/orders
 * Creates an order from the signed-in user's cart.
 * - With STRIPE_SECRET_KEY set: creates a Stripe Checkout session and
 *   returns { id, url }. The order is marked paid by the webhook.
 * - Without it (demo mode): returns { id, demo: true } and the order
 *   stays pending.
 * Stock is decremented only when payment is confirmed (webhook).
 */
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const userId = session.user.id as string;

    const body = await req.json().catch(() => ({}));
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    if (!address) {
      return NextResponse.json({ error: "Delivery address is required" }, { status: 400 });
    }

    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      include: { product: true },
    });
    if (cartItems.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }
    const outOfStock = cartItems.find((i) => i.product.stock < i.quantity);
    if (outOfStock) {
      return NextResponse.json(
        { error: `Not enough stock for ${outOfStock.product.name}` },
        { status: 400 }
      );
    }

    const total = cartItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          userId,
          total,
          status: "pending",
          address,
          phone: phone || null,
          items: {
            create: cartItems.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              price: i.product.price,
            })),
          },
        },
      });
      await tx.cartItem.deleteMany({ where: { userId } });
      return created;
    });

    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json({ id: order.id, demo: true });
    }

    const origin = new URL(req.url).origin;
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: cartItems.map((i) => ({
        quantity: i.quantity,
        price_data: {
          currency: "npr",
          unit_amount: Math.round(i.product.price * 100),
          product_data: { name: i.product.name },
        },
      })),
      success_url: `${origin}/orders/${order.id}?paid=1`,
      cancel_url: `${origin}/checkout?cancelled=1`,
      metadata: { orderId: order.id },
      payment_intent_data: { metadata: { orderId: order.id } },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeCheckoutSessionId: checkoutSession.id },
    });

    return NextResponse.json({ id: order.id, url: checkoutSession.url });
  } catch (err) {
    console.error("POST /api/orders failed", err);
    return NextResponse.json({ error: "Could not place order" }, { status: 500 });
  }
}
