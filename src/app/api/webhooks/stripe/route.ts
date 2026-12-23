import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

/**
 * POST /api/webhooks/stripe
 * Verifies the Stripe signature, then:
 * - checkout.session.completed: mark order paid (idempotent) and
 *   decrement stock for each item.
 * - checkout.session.expired: cancel a still-pending order.
 * - payment_intent.payment_failed: log only, order stays pending.
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json(
      { error: "Stripe webhooks are not configured" },
      { status: 500 }
    );
  }

  const payload = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      const paymentIntent =
        typeof session.payment_intent === "string" ? session.payment_intent : null;
      if (orderId) {
        await prisma.$transaction(async (tx) => {
          const order = await tx.order.findUnique({
            where: { id: orderId },
            include: { items: true },
          });
          if (!order) {
            console.warn(`Webhook: order ${orderId} not found`);
            return;
          }
          if (order.status === "paid") return; // idempotent replay
          if (order.status !== "pending") return;

          await tx.order.update({
            where: { id: order.id },
            data: {
              status: "paid",
              paymentIntentId: paymentIntent,
              stripeCheckoutSessionId: order.stripeCheckoutSessionId ?? session.id,
            },
          });

          for (const item of order.items) {
            const res = await tx.product.updateMany({
              where: { id: item.productId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (res.count === 0) {
              console.warn(
                `Webhook: could not decrement stock for product ${item.productId} (order ${order.id})`
              );
            }
          }
        });
      }
    } else if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      if (orderId) {
        await prisma.order.updateMany({
          where: { id: orderId, status: "pending" },
          data: { status: "cancelled" },
        });
      }
    } else if (event.type === "payment_intent.payment_failed") {
      const intent = event.data.object as Stripe.PaymentIntent;
      console.warn(`Payment failed for intent ${intent.id}: ${intent.last_payment_error?.message ?? "unknown"}`);
    }
  } catch (err) {
    console.error("Stripe webhook handling failed", err);
    return NextResponse.json({ error: "Webhook handling failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
