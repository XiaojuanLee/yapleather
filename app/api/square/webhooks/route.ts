
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "@/utils/db";

export const runtime = "nodejs";
    
class InventoryUnavailableError extends Error {
  constructor(
    message: string,
    public orderId: string
  ) {
    super(message);
    this.name = "InventoryUnavailableError";
  }
}

function verifySquareSignature(
  rawBody: string,
  signature: string,
  signatureKey: string,
  notificationUrl: string
) {
  const expectedSignature = createHmac("sha256", signatureKey)
    .update(notificationUrl + rawBody)
    .digest("base64");

  const expected = Buffer.from(expectedSignature);
  const received = Buffer.from(signature);

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
}

export async function POST(request: NextRequest) {
  // Variables declared outside try can also be used in catch.
  let paymentId: string | undefined;
  let eventId: string | undefined;
  let eventType: string | undefined;

  try {
    const signature = request.headers.get(
      "x-square-hmacsha256-signature"
    );

    const signatureKey =
      process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;

    const notificationUrl =
      process.env.SQUARE_WEBHOOK_URL;

    if (!signature || !signatureKey || !notificationUrl) {
      console.error("Square webhook configuration is missing.");

      return NextResponse.json(
        { error: "Webhook configuration is missing." },
        { status: 500 }
      );
    }

    // Read the original body for signature verification.
    const rawBody = await request.text();

    const isValid = verifySquareSignature(
      rawBody,
      signature,
      signatureKey,
      notificationUrl
    );

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Square signature." },
        { status: 403 }
      );
    }

    const event = JSON.parse(rawBody);

    eventId = event.event_id;
    eventType = event.type;

    if (!eventId || !eventType) {
      return NextResponse.json(
        { error: "Invalid webhook event." },
        { status: 400 }
      );
    }

    // Only process payment.updated events.
    if (eventType !== "payment.updated") {
      await db.squareWebhookEvent.create({
        data: {
          id: eventId,
          eventType,
          processed: true,
          processedAt: new Date(),
        },
      }).catch((error) => {
        if (error.code !== "P2002") throw error;
      });

      return NextResponse.json({ received: true });
    }

    const payment = event.data?.object?.payment;

    if (!payment?.id) {
      return NextResponse.json(
        { error: "Payment information is missing." },
        { status: 400 }
      );
    }

    paymentId = payment.id;

    // Only process completed payments.
    if (payment.status !== "COMPLETED") {
      await db.squareWebhookEvent.create({
        data: {
          id: eventId,
          eventType,
          processed: true,
          processedAt: new Date(),
        },
      }).catch((error) => {
        if (error.code !== "P2002") throw error;
      });

      return NextResponse.json({ received: true });
    }

    const squareOrderId = payment.order_id;

    if (!squareOrderId) {
      return NextResponse.json(
        { error: "Square order ID is missing." },
        { status: 400 }
      );
    }

    // Find the local order.
    const order = await db.order.findUnique({
      where: {
        squareOrderId,
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      console.error("Local order not found:", squareOrderId);

      return NextResponse.json(
        { error: "Local order not found." },
        { status: 404 }
      );
    }

    // Verify payment amount and currency.
    if (
      Number(payment.amount_money?.amount) !== order.totalAmount ||
      payment.amount_money?.currency !== order.currency ||
      order.currency !== "CAD"
    ) {
      console.error("Square payment amount mismatch:", {
        paymentAmount: payment.amount_money?.amount,
        orderAmount: order.totalAmount,
        paymentCurrency: payment.amount_money?.currency,
        orderCurrency: order.currency,
      });

      return NextResponse.json(
        { error: "Payment amount or currency mismatch." },
        { status: 400 }
      );
    }

    // Process payment and inventory changes atomically.
    await db.$transaction(async (tx) => {
      // Register this webhook event.
      await tx.squareWebhookEvent.create({
        data: {
          id: eventId!,
          eventType: eventType!,
          processed: false,
        },
      });

      const currentOrder = await tx.order.findUnique({
        where: {
          id: order.id,
        },
        include: {
          items: true,
        },
      });

      if (!currentOrder) {
        throw new Error("Order not found.");
      }

      // Claim the order once to prevent duplicate inventory changes.
      const claimed = await tx.order.updateMany({
        where: {
          id: currentOrder.id,
          paymentStatus: {
            not: "PAID",
          },
        },
        data: {
          paymentStatus: "PAID",
          squarePaymentId: paymentId!,
          paidAt: new Date(),
        },
      });

      if (claimed.count === 0) {
        await tx.squareWebhookEvent.update({
          where: {
            id: eventId!,
          },
          data: {
            processed: true,
            processedAt: new Date(),
          },
        });

        return;
      }

      // Process each order item.
      for (const item of currentOrder.items) {
        if (item.quantity <= 0) {
          throw new InventoryUnavailableError(
            "Invalid order item quantity.",
            currentOrder.id
          );
        }

        // PRODUCT: decrease product stock.
        if (item.itemType === "PRODUCT") {
          if (!item.productId) {
            throw new InventoryUnavailableError(
              "Product ID is missing.",
              currentOrder.id
            );
          }

          const updatedProduct = await tx.workshops.updateMany({
            where: {
              id: item.productId,
              stock: {
                gte: item.quantity,
              },
            },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });

          if (updatedProduct.count !== 1) {
            throw new InventoryUnavailableError(
              `Insufficient product stock: ${item.productId}`,
              currentOrder.id
            );
          }

          continue;
        }

        // WORKSHOP: increase booked seats.
        if (item.itemType === "WORKSHOP") {
          if (!item.workshopId || !item.sessionId) {
            throw new InventoryUnavailableError(
              "Workshop ID or session ID is missing.",
              currentOrder.id
            );
          }

          const session = await tx.workshopSession.findFirst({
            where: {
              id: item.sessionId,
              workshopId: item.workshopId,
              isActive: true,
              scheduledDate: {
                gt: new Date(),
              },
            },
            select: {
              id: true,
              capacity: true,
              bookedSeats: true,
            },
          });

          if (!session) {
            throw new InventoryUnavailableError(
              `Workshop session not found: ${item.sessionId}`,
              currentOrder.id
            );
          }

          const remainingSeats =
            session.capacity - session.bookedSeats;

          if (remainingSeats < item.quantity) {
            throw new InventoryUnavailableError(
              `Not enough seats for session: ${item.sessionId}`,
              currentOrder.id
            );
          }

          // Update only if bookedSeats has not changed.
          // This helps prevent concurrent overbooking.
          const updatedSession =
            await tx.workshopSession.updateMany({
              where: {
                id: session.id,
                workshopId: item.workshopId,
                isActive: true,
                scheduledDate: {
                  gt: new Date(),
                },
                capacity: session.capacity,
                bookedSeats: session.bookedSeats,
              },
              data: {
                bookedSeats: {
                  increment: item.quantity,
                },
              },
            });

          if (updatedSession.count !== 1) {
            throw new InventoryUnavailableError(
              `Workshop seats changed during payment processing: ${item.sessionId}`,
              currentOrder.id
            );
          }

          continue;
        }

        throw new InventoryUnavailableError(
          `Unknown order item type: ${item.itemType}`,
          currentOrder.id
        );
      }

      // All items processed successfully.
      await tx.order.update({
        where: {
          id: currentOrder.id,
        },
        data: {
          status: "CONFIRMED",
          paymentStatus: "PAID",
          squarePaymentId: paymentId!,
          paidAt: new Date(),
        },
      });

      await tx.squareWebhookEvent.update({
        where: {
          id: eventId!,
        },
        data: {
          processed: true,
          processedAt: new Date(),
        },
      });
    });

    return NextResponse.json({
      received: true,
    });

  } catch (error: unknown) {
    // Payment completed, but stock or workshop seats
    // could not be reserved.
    if (error instanceof InventoryUnavailableError) {
      console.error(
        "PAID ORDER REQUIRES MANUAL REVIEW:",
        error.message
      );

      if (!paymentId || !eventId || !eventType) {
        console.error("Payment or event information is missing.");

        return NextResponse.json(
          { error: "Payment information is missing." },
          { status: 500 }
        );
      }

      try {
        await db.$transaction(async (tx) => {
          // Keep the payment recorded as PAID.
          // Mark the order CANCELLED for manual review.
          await tx.order.updateMany({
            where: {
              id: error.orderId,
              status: {
                not: "CONFIRMED",
              },
            },
            data: {
              status: "CANCELLED",
              paymentStatus: "PAID",
              squarePaymentId: paymentId!,
              paidAt: new Date(),
            },
          });

          // Record this event so it is not processed repeatedly.
          await tx.squareWebhookEvent.create({
            data: {
              id: eventId!,
              eventType: eventType!,
              processed: true,
              processedAt: new Date(),
            },
          });
        });

        return NextResponse.json({
          received: true,
          requiresManualReview: true,
        });

      } catch (recordError) {
        if (
          typeof recordError === "object" &&
          recordError !== null &&
          "code" in recordError &&
          recordError.code === "P2002"
        ) {
          return NextResponse.json({
            received: true,
            duplicate: true,
          });
        }

        console.error(
          "Could not record inventory failure:",
          recordError
        );

        return NextResponse.json(
          { error: "Could not record payment inventory failure." },
          { status: 500 }
        );
      }
    }

    // Duplicate webhook event.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json({
        received: true,
        duplicate: true,
      });
    }

    console.error("Square webhook error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
