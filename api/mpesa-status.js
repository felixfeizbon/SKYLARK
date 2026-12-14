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
    const isProd = process.env.MPESA_ENV === "production";
    const businessShortCode = isProd
      ? (process.env.MPESA_STORE_NUMBER || "570068")
      : "174379";
    const effectivePasskey = isProd
      ? process.env.MPESA_PASSKEY
      : (process.env.MPESA_PASSKEY || "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919");

    const { token, baseUrl } = await getAccessToken(consumerKey, consumerSecret, isProd);
    const timestamp = getTimestamp();
    const password = Buffer.from(`${businessShortCode}${effectivePasskey}${timestamp}`).toString("base64");

    const queryRes = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        BusinessShortCode: businessShortCode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId
      })
    });

    const data = await queryRes.json();

    // Safaricom returns errorCode "500.001.1001" while transaction is still being processed
    if (data.errorCode === "500.001.1001" || data.ResultCode === undefined) {
      return res.status(200).json({
        ok: true,
        resultCode: "PENDING",
        resultDesc: "Waiting for customer PIN..."
      });
    }

    return res.status(200).json({
      ok: true,
      resultCode: String(data.ResultCode),
      resultDesc: data.ResultDesc || "Completed",
      raw: data
    });
  } catch (err) {
    return res.status(200).json({
      ok: false,
      resultCode: "PENDING",
      resultDesc: err.message || "Checking status..."
    });
  }
}
