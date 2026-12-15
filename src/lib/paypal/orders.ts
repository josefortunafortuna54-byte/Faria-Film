import {
  CheckoutPaymentIntent,
  OrdersController,
  type Order,
} from "@paypal/paypal-server-sdk";
import { formatPaymentAmount } from "@/lib/payments/rules";
import { getPaypalClient } from "./client";

let controller: OrdersController | null = null;

function ordersController(): OrdersController {
  if (!controller) controller = new OrdersController(getPaypalClient());
  return controller;
}

export async function createPayPalOrder(input: {
  amount: number;
  description: string;
}): Promise<string> {
  const { result } = await ordersController().createOrder({
    body: {
      intent: CheckoutPaymentIntent.Capture,
      purchaseUnits: [
        {
          amount: {
            currencyCode: "USD",
            value: formatPaymentAmount(input.amount),
          },
          description: input.description.slice(0, 120),
        },
      ],
    },
  });

  if (!result.id) {
    throw new Error("PayPal order creation failed: missing order ID");
  }
  return result.id;
}

export async function capturePayPalOrder(orderId: string): Promise<Order> {
  const { result } = await ordersController().captureOrder({ id: orderId });
  return result;
}

/** Re-fetch de uma ordem com as nossas credenciais (fonte de verdade dos webhooks). */
export async function getPayPalOrder(orderId: string): Promise<Order | null> {
  try {
    const { result } = await ordersController().getOrder({ id: orderId });
    return result;
  } catch {
    return null;
  }
}

/** Valor e moeda capturados da primeira purchase unit de uma ordem. */
export function orderCaptureAmount(order: Order): {
  value: string | null;
  currency: string | null;
} {
  const unit = order.purchaseUnits?.[0];
  return {
    value: unit?.amount?.value ?? null,
    currency: unit?.amount?.currencyCode ?? null,
  };
}
