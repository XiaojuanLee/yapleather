
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/utils/db";
import { createSquarePaymentLink } from "@/lib/square";

export const runtime = "nodejs";

type CartInput = {
  id: string;
  itemType?: "PRODUCT" | "WORKSHOP";
  workshopId?: string;
  sessionId?: string;
  quantity: number;
};

type NormalizedCartItem = {
  itemType: "PRODUCT" | "WORKSHOP";
  id: string;
  workshopId?: string;
  sessionId?: string;
  quantity: number;
};

type PreparedOrderItem = {
  itemType: "PRODUCT" | "WORKSHOP";
  productId?: string;
  workshopId?: string;
  sessionId?: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

class CheckoutValidationError extends Error {}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      fullName,
      email,
      phone,
      addressLine1,
      addressLine2,
      city,
      province,
      postalCode,
      country,
      items,
    } = body;

    // 1. Validate customer information
    if (
      !fullName ||
      !email ||
      !phone ||
      !addressLine1 ||
      !city ||
      !province ||
      !postalCode ||
      !country
    ) {
      throw new CheckoutValidationError(
        "Please complete all required customer and address fields."
      );
    }

    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new CheckoutValidationError(
        "Please enter a valid email address."
      );
    }

    // 2. Validate cart
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      throw new CheckoutValidationError(
        "Your cart is empty or invalid."
      );
    }

    const quantities = new Map<string, NormalizedCartItem>();

    for (const item of items as CartInput[]) {
      if (
        !item ||
        typeof item.id !== "string" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 20
      ) {
        throw new CheckoutValidationError("Invalid cart item.");
      }

      // Old saved cart entries without itemType are Products.
      const itemType = item.itemType ?? "PRODUCT";

      if (itemType !== "PRODUCT" && itemType !== "WORKSHOP") {
        throw new CheckoutValidationError("Invalid item type.");
      }

      let key: string;

      if (itemType === "WORKSHOP") {
        if (
          typeof item.workshopId !== "string" ||
          typeof item.sessionId !== "string"
        ) {
          throw new CheckoutValidationError(
            "Workshop session information is missing."
          );
        }

        key = `WORKSHOP:${item.workshopId}:${item.sessionId}`;
      } else {
        key = `PRODUCT:${item.id}`;
      }

      const existing = quantities.get(key);

      if (existing) {
        existing.quantity += item.quantity;
      } else {
        quantities.set(key, {
          itemType,
          id: item.id,
          workshopId: item.workshopId,
          sessionId: item.sessionId,
          quantity: item.quantity,
        });
      }
    }

    const cartItems = Array.from(quantities.values());

    for (const item of cartItems) {
      if (item.quantity > 20) {
        throw new CheckoutValidationError(
          "Maximum quantity per item is 20."
        );
      }
    }

    // 3. Separate Product and Workshop items
    const productItems = cartItems.filter(
      (item) => item.itemType === "PRODUCT"
    );

    const workshopItems = cartItems.filter(
      (item) => item.itemType === "WORKSHOP"
    );

    const preparedOrderItems: PreparedOrderItem[] = [];

    // 4. Validate Products
    if (productItems.length > 0) {
      const products = await db.workshops.findMany({
        where: {
          id: {
            in: productItems.map((item) => item.id),
          },
          isActive: true,
        },
      });

      if (products.length !== productItems.length) {
        throw new CheckoutValidationError(
          "One or more products are unavailable."
        );
      }

      for (const cartItem of productItems) {
        const product = products.find(
          (item) => item.id === cartItem.id
        );

        if (!product) {
          throw new CheckoutValidationError(
            "One or more products are unavailable."
          );
        }

        if (product.stock < cartItem.quantity) {
          throw new CheckoutValidationError(
            `${product.productName} does not have enough stock.`
          );
        }

        if (
          !Number.isSafeInteger(product.price) ||
          product.price <= 0
        ) {
          throw new CheckoutValidationError(
            "Invalid product price."
          );
        }

        const unitPrice = product.price * 100;

        preparedOrderItems.push({
          itemType: "PRODUCT",
          productId: product.id,
          itemName: product.productName,
          unitPrice,
          quantity: cartItem.quantity,
          lineTotal: unitPrice * cartItem.quantity,
        });
      }
    }

    // 5. Validate Workshops and Sessions
    if (workshopItems.length > 0) {
      const workshopIds = [
        ...new Set(
          workshopItems.map((item) => item.workshopId!)
        ),
      ];

      const sessionIds = [
        ...new Set(
          workshopItems.map((item) => item.sessionId!)
        ),
      ];

      const workshops = await db.workshop.findMany({
        where: {
          id: {
            in: workshopIds,
          },
          isActive: true,
        },
        select: {
          id: true,
          workshopName: true,
          price: true,
          sessions: {
            where: {
              id: {
                in: sessionIds,
              },
              isActive: true,
              scheduledDate: {
                gte: new Date(),
              },
            },
            select: {
              id: true,
              workshopId: true,
              capacity: true,
              bookedSeats: true,
            },
          },
        },
      });

      for (const cartItem of workshopItems) {
        const workshop = workshops.find(
          (item) => item.id === cartItem.workshopId
        );

        if (!workshop) {
          throw new CheckoutValidationError(
            "One or more workshops are unavailable."
          );
        }

        const session = workshop.sessions.find(
          (item) =>
            item.id === cartItem.sessionId &&
            item.workshopId === cartItem.workshopId
        );

        if (!session) {
          throw new CheckoutValidationError(
            "The selected workshop session is unavailable."
          );
        }

        const remainingSeats =
          session.capacity - session.bookedSeats;

        if (remainingSeats < cartItem.quantity) {
          throw new CheckoutValidationError(
            `Not enough seats available for ${workshop.workshopName}.`
          );
        }

        if (
          !Number.isSafeInteger(workshop.price) ||
          workshop.price <= 0
        ) {
          throw new CheckoutValidationError(
            "Invalid workshop price."
          );
        }

        const unitPrice = workshop.price * 100;

        preparedOrderItems.push({
          itemType: "WORKSHOP",
          workshopId: workshop.id,
          sessionId: session.id,
          itemName: workshop.workshopName,
          unitPrice,
          quantity: cartItem.quantity,
          lineTotal: unitPrice * cartItem.quantity,
        });
      }
    }

    // 6. Calculate order total using database prices
    const subtotal = preparedOrderItems.reduce(
      (total, item) => total + item.lineTotal,
      0
    );

    if (!Number.isSafeInteger(subtotal) || subtotal <= 0) {
      throw new CheckoutValidationError(
        "Invalid order total."
      );
    }

    const taxAmount = 0;
    const totalAmount = subtotal;

    // 7. Create local order
    const order = await db.order.create({
      data: {
        fullName,
        email,
        phone,

        addressLine1,
        addressLine2: addressLine2 || null,
        city,
        province,
        postalCode,
        country,

        subtotal,
        taxAmount,
        totalAmount,
        currency: "CAD",

        status: "PENDING",
        paymentStatus: "UNPAID",

        items: {
          create: preparedOrderItems.map((item) => ({
            itemType: item.itemType,
            productId: item.productId ?? null,
            workshopId: item.workshopId ?? null,
            sessionId: item.sessionId ?? null,
            itemName: item.itemName,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
          })),
        },
      },
    });

    // 8. Create Square Payment Link
    try {
      const square = await createSquarePaymentLink({
        orderId: order.id,
        items: preparedOrderItems.map((item) => ({
          name: item.itemName,
          quantity: item.quantity,
          priceInCents: item.unitPrice,
        })),
      });

      // 9. Save Square information
      await db.order.update({
        where: {
          id: order.id,
        },
        data: {
          squarePaymentLinkId: square.paymentLinkId,
          squarePaymentUrl: square.paymentUrl,
          squareOrderId: square.squareOrderId,
        },
      });

      return NextResponse.json({
        success: true,
        url: square.paymentUrl,
        orderId: order.id,
      });
    } catch (squareError) {
      await db.order.update({
        where: {
          id: order.id,
        },
        data: {
          status: "CANCELLED",
          paymentStatus: "FAILED",
        },
      });

      throw squareError;
    }
  } catch (error) {
    console.error("Checkout error:", error);

    const isValidationError =
      error instanceof CheckoutValidationError;

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Checkout failed. Please try again.",
      },
      {
        status: isValidationError ? 400 : 500,
      }
    );
  }
}
