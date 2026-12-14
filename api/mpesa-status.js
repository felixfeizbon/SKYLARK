function getTimestamp() {
  const now = new Date();
  const eastAfrica = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const pad = n => String(n).padStart(2, "0");
  return (
    eastAfrica.getUTCFullYear().toString() +
    pad(eastAfrica.getUTCMonth() + 1) +
    pad(eastAfrica.getUTCDate()) +
    pad(eastAfrica.getUTCHours()) +
    pad(eastAfrica.getUTCMinutes()) +
    pad(eastAfrica.getUTCSeconds())
  );
}

async function getAccessToken(consumerKey, consumerSecret, isProd) {
  const baseUrl = isProd
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
  const res = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.errorMessage || "Token error");
  return { token: data.access_token, baseUrl };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { checkoutRequestId } = req.body || {};
    if (!checkoutRequestId) {
      return res.status(400).json({ error: "checkoutRequestId is required." });
    }

    const consumerKey = process.env.MPESA_CONSUMER_KEY;
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
    const passkey = process.env.MPESA_PASSKEY;
    const storeNumber = process.env.MPESA_STORE_NUMBER || "570068";
    const isProd = process.env.MPESA_ENV === "production";

    const { token, baseUrl } = await getAccessToken(consumerKey, consumerSecret, isProd);
    const timestamp = getTimestamp();
    const password = Buffer.from(`${storeNumber}${passkey}${timestamp}`).toString("base64");

    const queryRes = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        BusinessShortCode: storeNumber,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId
      })
    });

    const data = await queryRes.json();
    // ResultCode "0" = Paid, "1032" = Cancelled by user, "1037" = Timeout, undefined/pending = still processing
    return res.status(200).json({
      ok: true,
      resultCode: data.ResultCode !== undefined ? String(data.ResultCode) : "PENDING",
      resultDesc: data.ResultDesc || data.errorMessage || "Waiting for customer PIN...",
      raw: data
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Status check failed." });
  }
}
