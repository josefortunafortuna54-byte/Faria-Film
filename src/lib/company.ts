/**
 * Dados reais da empresa e pagamentos — Angola Mbanza Filmes / Cinebooktunnel.
 * Preencher com os valores oficiais antes do lançamento.
 * Deixar string vazia para ocultar o bloco no checkout.
 */
export type PaymentAccount = {
  /** Ex.: "MULTICAixa Express" ou "Banco ..." */
  label: string;
  /** Número, IBAN ou conta */
  account: string;
  /** Titular da conta */
  holder: string;
  /** Nota opcional (ex.: como indicar referência) */
  note?: string;
};

export type CompanyInfo = {
  name: string;
  supportEmail: string;
  phone: string;
  address: string;
};

export const company: CompanyInfo = {
  name: "Angola Mbanza Filmes",
  supportEmail: "filmesamc@gmail.com",
  phone: "+244 973 984 035",
  address: "",
};

export const paymentAccounts: {
  AOA: PaymentAccount | null;
  USD: PaymentAccount | null;
} = {
  AOA: {
    label: "",
    account: "",
    holder: "",
    note: "",
  },
  USD: {
    label: "PayPal",
    account: "africandreaminvestments@gmail.com",
    holder: "",
    note: "Pagamento via PayPal (USD).",
  },
};

export function activePaymentAccounts(): {
  currency: "AOA" | "USD";
  account: PaymentAccount;
}[] {
  return (["AOA", "USD"] as const)
    .map((currency) => {
      const account = paymentAccounts[currency];
      if (!account || !account.account.trim()) return null;
      return { currency, account };
    })
    .filter((x): x is { currency: "AOA" | "USD"; account: PaymentAccount } =>
      Boolean(x),
    );
}
