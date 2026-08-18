export type EsewaConfig = {
  merchantCode: string;
  actionUrl: string;
  statusUrl: string;
};

export function esewaConfig(): EsewaConfig {
  const dev = process.env.PAYMENT_ENV !== "prod";
  return {
    merchantCode: process.env.ESEWA_MERCHANT_CODE || "",
    actionUrl: dev
      ? "https://uat.esewa.com.np/epay/main"
      : "https://esewa.com.np/epay/main",
    statusUrl: dev
      ? "https://uat.esewa.com.np/api/epay/transection/v1/status"
      : "https://esewa.com.np/api/epay/transection/v1/status",
  };
}

export type EsewaFormFields = {
  amt: string;
  psc: string;
  pdc: string;
  txAmt: string;
  tAmt: string;
  pid: string;
  scd: string;
  su: string;
  fu: string;
};

export function esewaFormFields(params: {
  orderNumber: string;
  amount: number; // NPR (int)
  returnUrl: string;
  failureUrl: string;
}): { actionUrl: string; fields: EsewaFormFields } {
  const { merchantCode, actionUrl } = esewaConfig();
  return {
    actionUrl,
    fields: {
      amt: String(params.amount),
      psc: "0",
      pdc: "0",
      txAmt: "0",
      tAmt: String(params.amount),
      pid: params.orderNumber,
      scd: merchantCode,
      su: params.returnUrl,
      fu: params.failureUrl,
    },
  };
}

export async function esewaVerify(params: {
  amount: number;
  orderNumber: string;
  refId: string;
}): Promise<{ ok: boolean; message?: string }> {
  const { merchantCode, statusUrl } = esewaConfig();
  const url = new URL(statusUrl);
  url.searchParams.set("amt", String(params.amount));
  url.searchParams.set("pid", params.orderNumber);
  url.searchParams.set("scd", merchantCode);
  url.searchParams.set("rid", params.refId);

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return { ok: false, message: `eSewa status error ${res.status}` };

  const data = (await res.json()) as { response_code?: string; response_message?: string };
  if (data.response_code === "Success") return { ok: true };
  return { ok: false, message: data.response_message ?? "eSewa verification failed" };
}
