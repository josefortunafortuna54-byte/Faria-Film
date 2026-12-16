import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  amountsMatch,
  formatPaymentAmount,
  isValidAngolanMobile,
  normalizeMobile,
  onlineProviderForPlan,
  onlineProvidersForPlan,
  parseMulticaixaTransaction,
  parsePayPalWebhook,
  parseStripeCheckoutEvent,
  stripeMinorUnits,
} from "../src/lib/payments/rules.ts";

describe("onlineProviderForPlan", () => {
  it("routes USD plans to PayPal", () => {
    assert.equal(onlineProviderForPlan({ currency: "USD" }), "paypal");
  });

  it("routes AOA plans to Multicaixa", () => {
    assert.equal(onlineProviderForPlan({ currency: "AOA" }), "multicaixa");
  });

  it("rejects unknown currencies", () => {
    // @ts-expect-error valor inválido proposital
    assert.equal(onlineProviderForPlan({ currency: "EUR" }), null);
  });
});

describe("onlineProvidersForPlan", () => {
  it("offers PayPal plus Stripe for USD", () => {
    assert.deepEqual(onlineProvidersForPlan({ currency: "USD" }), [
      "paypal",
      "stripe",
    ]);
  });

  it("offers Multicaixa plus Stripe for AOA", () => {
    assert.deepEqual(onlineProvidersForPlan({ currency: "AOA" }), [
      "multicaixa",
      "stripe",
    ]);
  });

  it("rejects unknown currencies", () => {
    // @ts-expect-error valor inválido proposital
    assert.deepEqual(onlineProvidersForPlan({ currency: "EUR" }), []);
  });
});

describe("stripeMinorUnits", () => {
  it("converts two-decimal currencies to cents", () => {
    assert.equal(stripeMinorUnits(5), 500);
    assert.equal(stripeMinorUnits(15000.5), 1500050);
    assert.equal(stripeMinorUnits(0.999), 100);
  });
});

describe("parseStripeCheckoutEvent", () => {
  it("extracts session data from checkout.session.completed", () => {
    const info = parseStripeCheckoutEvent({
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_123",
          payment_status: "paid",
          amount_total: 1500000,
          currency: "AOA",
        },
      },
    });
    assert.deepEqual(info, {
      event: "checkout.session.completed",
      sessionId: "cs_test_123",
      paymentStatus: "paid",
      amountTotal: 1500000,
      currency: "aoa",
    });
  });

  it("flags expired sessions", () => {
    const info = parseStripeCheckoutEvent({
      type: "checkout.session.expired",
      data: { object: { id: "cs_test_456", payment_status: "unpaid" } },
    });
    assert.equal(info?.event, "checkout.session.expired");
    assert.equal(info?.paymentStatus, "unpaid");
    assert.equal(info?.amountTotal, null);
  });

  it("returns null for garbage payloads", () => {
    assert.equal(parseStripeCheckoutEvent(null), null);
    assert.equal(parseStripeCheckoutEvent("nope"), null);
    assert.equal(parseStripeCheckoutEvent({ foo: "bar" }), null);
    assert.equal(
      parseStripeCheckoutEvent({ type: "checkout.session.completed" }),
      null,
    );
    assert.equal(
      parseStripeCheckoutEvent({
        type: "checkout.session.completed",
        data: { object: { payment_status: "paid" } },
      }),
      null,
    );
  });
});

describe("formatPaymentAmount", () => {
  it("formats with two decimals", () => {
    assert.equal(formatPaymentAmount(5), "5.00");
    assert.equal(formatPaymentAmount(15000), "15000.00");
    assert.equal(formatPaymentAmount(15000.5), "15000.50");
  });
});

describe("amountsMatch", () => {
  it("compares numeric strings with tolerance", () => {
    assert.equal(amountsMatch("15000.00", 15000), true);
    assert.equal(amountsMatch(5, "5.00"), true);
    assert.equal(amountsMatch("5.004", "5.00"), true);
    assert.equal(amountsMatch("5.01", "5.00"), false);
    assert.equal(amountsMatch(null, 5), false);
    assert.equal(amountsMatch("abc", 5), false);
  });
});

describe("isValidAngolanMobile", () => {
  it("accepts 9-digit numbers starting with 9", () => {
    assert.equal(isValidAngolanMobile("900123456"), true);
    assert.equal(isValidAngolanMobile("900 123 456"), true);
    assert.equal(isValidAngolanMobile("912-345-678"), true);
  });

  it("rejects other formats", () => {
    assert.equal(isValidAngolanMobile("244900123456"), false);
    assert.equal(isValidAngolanMobile("800123456"), false);
    assert.equal(isValidAngolanMobile("9001234567"), false);
    assert.equal(isValidAngolanMobile(""), false);
  });
});

describe("normalizeMobile", () => {
  it("strips separators", () => {
    assert.equal(normalizeMobile("900 123 456"), "900123456");
    assert.equal(normalizeMobile("912-345-678"), "912345678");
  });
});

describe("parsePayPalWebhook", () => {
  it("extracts the order id from CHECKOUT.ORDER events", () => {
    const info = parsePayPalWebhook({
      event_type: "CHECKOUT.ORDER.APPROVED",
      resource: { id: "ORDER123" },
    });
    assert.deepEqual(info, {
      event: "CHECKOUT.ORDER.APPROVED",
      orderId: "ORDER123",
      denied: false,
    });
  });

  it("extracts the order id from capture events via supplementary data", () => {
    const info = parsePayPalWebhook({
      event_type: "PAYMENT.CAPTURE.COMPLETED",
      resource: {
        id: "CAPTURE456",
        supplementary_data: { related_ids: { order_id: "ORDER789" } },
      },
    });
    assert.equal(info?.orderId, "ORDER789");
    assert.equal(info?.denied, false);
  });

  it("flags denied events", () => {
    const info = parsePayPalWebhook({
      event_type: "PAYMENT.CAPTURE.DENIED",
      resource: { id: "ORDER123" },
    });
    assert.equal(info?.denied, true);
    assert.equal(info?.orderId, "ORDER123");
  });

  it("returns null for garbage payloads", () => {
    assert.equal(parsePayPalWebhook(null), null);
    assert.equal(parsePayPalWebhook("nope"), null);
    assert.equal(parsePayPalWebhook({ foo: "bar" }), null);
  });
});

describe("parseMulticaixaTransaction", () => {
  it("normalizes an accepted transaction", () => {
    const tx = parseMulticaixaTransaction({
      id: "2KaABHhzBVa6qFHeJOebJDle8vG",
      amount: "15000.00",
      status: "accepted",
      status_reason: null,
      type: "payment",
    });
    assert.deepEqual(tx, {
      id: "2KaABHhzBVa6qFHeJOebJDle8vG",
      amount: "15000.00",
      status: "accepted",
      statusReason: null,
    });
  });

  it("treats a missing status as pending", () => {
    const tx = parseMulticaixaTransaction({ id: "abc123" });
    assert.equal(tx?.status, "pending");
    assert.equal(tx?.amount, null);
  });

  it("keeps rejection reasons", () => {
    const tx = parseMulticaixaTransaction({
      id: "abc123",
      amount: "5.00",
      status: "rejected",
      status_reason: 3000,
    });
    assert.equal(tx?.status, "rejected");
    assert.equal(tx?.statusReason, "3000");
  });

  it("returns null without an id", () => {
    assert.equal(parseMulticaixaTransaction({ status: "accepted" }), null);
    assert.equal(parseMulticaixaTransaction(null), null);
    assert.equal(parseMulticaixaTransaction([1, 2, 3]), null);
  });
});
