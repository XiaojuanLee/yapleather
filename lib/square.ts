const SQUARE_BASE_URL =
  process.env.SQUARE_ENV === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";

export async function createSquarePaymentLink(data: {
  orderId: string;
  items: {
    name: string;
    quantity: number;
    priceInCents: number;
  }[];
}) {
  const accessToken = process.env.SQUARE_ACCESS_TOKEN;
  const locationId = process.env.SQUARE_LOCATION_ID;
  const siteUrl = process.env.NEXT_PUBLIC_WEBSITE_URL;

const missingVariables = [
  !accessToken && "SQUARE_ACCESS_TOKEN",
  !locationId && "SQUARE_LOCATION_ID",
  !siteUrl && "NEXT_PUBLIC_SITE_URL",
].filter(Boolean);

if (missingVariables.length > 0) {
  console.error(
    "Missing Square environment variables:",
    missingVariables
  );

  throw new Error(
    `Missing environment variables: ${missingVariables.join(", ")}`
  );
}

  const response = await fetch(
    `${SQUARE_BASE_URL}/v2/online-checkout/payment-links`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": "2026-11-18",
      },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        description: `YAPLEATHER Order ${data.orderId}`,
        order: {
          location_id: locationId,
          reference_id: data.orderId,
          line_items: data.items.map((item) => ({
            name: item.name,
            quantity: String(item.quantity),
            base_price_money: {
              amount: item.priceInCents,
              currency: "CAD",
            },
          })),
        },
        checkout_options: {
          redirect_url: `${siteUrl}/checkout/success?orderId=${data.orderId}`,
          ask_for_shipping_address: false,
        },
        pre_populated_data: {
          buyer_email: undefined,
        },
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    console.error("Square API error:", result);
    throw new Error("Unable to create Square payment link.");
  }

  if (!result.payment_link?.url) {
    throw new Error("Square did not return a payment URL.");
  }

  return {
    paymentLinkId: result.payment_link.id as string,
    paymentUrl: result.payment_link.url as string,
    squareOrderId: result.payment_link.order_id as string,
  };
}