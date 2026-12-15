import {
  parseMulticaixaTransaction,
  type MulticaixaTransaction,
} from "./rules";

function baseUrl(): string {
  return (
    process.env.MULTICAIXA_BASE_URL || "https://api.sandbox.proxypay.co.ao"
  ).replace(/\/+$/, "");
}

function authHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${process.env.MULTICAIXA_TOKEN ?? ""}`,
    "Content-Type": "application/json",
  };
}

function posId(): number {
  return Number(process.env.MULTICAIXA_POS_ID);
}

/**
 * Cria uma transação de pagamento via ProxyPay OPG (Multicaixa Express).
 * O cliente recebe o pedido no telemóvel e confirma na app.
 */
export async function createMulticaixaTransaction(input: {
  amount: string;
  mobile: string;
  callbackUrl: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const token = process.env.MULTICAIXA_TOKEN;
  const pos = posId();
  if (!token || !Number.isFinite(pos)) {
    return { ok: false, error: "multicaixa_not_configured" };
  }

  try {
    const response = await fetch(`${baseUrl()}/opg/v1/transactions`, {
      method: "POST",
      headers: {
        ...authHeaders(),
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        type: "payment",
        pos_id: pos,
        mobile: input.mobile,
        amount: input.amount,
        callback_url: input.callbackUrl,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      return { ok: false, error: `proxypay_${response.status}` };
    }

    const data = (await response.json()) as { id?: string };
    if (!data.id) return { ok: false, error: "proxypay_missing_id" };
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, error: "proxypay_unreachable" };
  }
}

/**
 * Re-fetch de uma transação com as nossas credenciais (fonte de verdade).
 * `status` null na API significa ainda pendente.
 */
export async function fetchMulticaixaTransaction(
  id: string,
): Promise<MulticaixaTransaction | null> {
  const token = process.env.MULTICAIXA_TOKEN;
  if (!token || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;

  try {
    const response = await fetch(
      `${baseUrl()}/opg/v1/transactions/${encodeURIComponent(id)}`,
      { headers: authHeaders(), cache: "no-store" },
    );
    if (!response.ok) return null;
    return parseMulticaixaTransaction(await response.json());
  } catch {
    return null;
  }
}
