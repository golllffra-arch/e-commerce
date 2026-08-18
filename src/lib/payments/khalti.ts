export type KhaltiConfig = {
  secretKey: string;
  initiateUrl: string;
  lookupUrl: string;
};

export function khaltiConfig(): KhaltiConfig {
  const dev = process.env.PAYMENT_ENV !== "prod";
  return {
    secretKey: process.env.KHALTI_SECRET_KEY || "",
    initiateUrl: dev
      ? "https://dev.khalti.com/api/v2/epayment/initiate/"
      : "https://pay.khalti.com/api/v2/epayment/initiate/",
    lookupUrl: dev
      ? "https://dev.khalti.com/api/v2/epayment/lookup/"
      : "https://pay.khalti.com/api/v2/epayment/lookup/",
  };
}

export type KhaltiCustomer = {
  name: string;
  email?: string;
  phone?: string;
};

export async function khaltiInitiate(params: {
  amount: number; // NPR (int)
  purchaseOrderId: string;
  purchaseOrderName: string;
  returnUrl: string;
  websiteUrl: string;
  customer: KhaltiCustomer;
}): Promise<{ ok: true; pidx: string; paymentUrl: string } | { ok: false; error: string }> {
  const { secretKey, initiateUrl } = khaltiConfig();
  if (!secretKey) return { ok: false, error: "Khalti is not configured" };

  const res = await fetch(initiateUrl, {
    method: "POST",
    headers: {
      Authorization: `Key ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      return_url: params.returnUrl,
      website_url: params.websiteUrl,
      amount: params.amount * 100, // paisa
      purchase_order_id: params.purchaseOrderId,
      purchase_order_name: params.purchaseOrderName,
      customer_info: params.customer,
    }),
  });

  const data = (await res.json()) as {
    pidx?: string;
    payment_url?: string;
    error_key?: string;
    detail?: string;
  };

  if (!res.ok || !data.pidx || !data.payment_url) {
    return {
      ok: false,
      error: data.detail || data.error_key || `Khalti error ${res.status}`,
    };
  }
  return { ok: true, pidx: data.pidx, paymentUrl: data.payment_url };
}

export async function khaltiLookup(pidx: string): Promise<
  { ok: true; status: string; amount: number } | { ok: false; error: string }
> {
  const { secretKey, lookupUrl } = khaltiConfig();
  if (!secretKey) return { ok: false, error: "Khalti is not configured" };

  const res = await fetch(lookupUrl, {
    method: "POST",
    headers: {
      Authorization: `Key ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ pidx }),
  });

  const data = (await res.json()) as {
    status?: string;
    total_amount?: number;
    error_key?: string;
    detail?: string;
  };

  if (!res.ok || !data.status) {
    return { ok: false, error: data.detail || data.error_key || `Khalti error ${res.status}` };
  }
  return {
    ok: true,
    status: data.status,
    amount: Math.round((data.total_amount ?? 0) / 100),
  };
}
