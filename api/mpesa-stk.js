function formatPhone254(rawPhone) {
  let digits = String(rawPhone || "").replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    digits = "254" + digits.slice(1);
  } else if (digits.length === 9 && (digits.startsWith("7") || digits.startsWith("1"))) {
    digits = "254" + digits;
  }
  return /^254[17]\d{8}$/.test(digits) ? digits : null;
}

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
  const res = await fetch(
    `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: { Authorization: `Basic ${auth}` }
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Daraja token error (${res.status}): ${text}`);
  }

  const data = await res.json();
  return { token: data.access_token, baseUrl };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { phone, amount, accountRef = "SKYLARKPOS" } = req.body || {};
    const partyA = formatPhone254(phone);
    const numericAmount = Math.round(Number(amount));

    if (!partyA) {
      return res.status(400).json({ error: "Enter a valid Safaricom/Airtel number (e.g. 0712345678 or 254712345678)." });
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 1) {
      return res.status(400).json({ error: "Amount must be at least KES 1." });
    }

    const consumerKey = process.env.MPESA_CONSUMER_KEY;
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
    const isProd = process.env.MPESA_ENV === "production";

    const businessShortCode = isProd
      ? (process.env.MPESA_STORE_NUMBER || "570068")
      : "174379";
    const partyB = isProd
      ? (process.env.MPESA_TILL_NUMBER || "937612")
      : "174379";
    const transactionType = isProd
      ? "CustomerBuyGoodsOnline"
      : "CustomerPayBillOnline";
    const effectivePasskey = isProd
      ? process.env.MPESA_PASSKEY
      : (process.env.MPESA_PASSKEY || "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919");

    if (!consumerKey || !consumerSecret || !effectivePasskey) {
      return res.status(500).json({ error: "Missing M-Pesa server environment variables." });
    }

    const { token, baseUrl } = await getAccessToken(consumerKey, consumerSecret, isProd);
    const timestamp = getTimestamp();
    const password = Buffer.from(`${businessShortCode}${effectivePasskey}${timestamp}`).toString("base64");

    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const protocol = req.headers["x-forwarded-proto"] || "https";
    const callbackUrl = process.env.MPESA_CALLBACK_URL || `${protocol}://${host}/api/mpesa-callback`;

    const stkPayload = {
      BusinessShortCode: businessShortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: transactionType,
      Amount: numericAmount,
      PartyA: partyA,
      PartyB: partyB,
      PhoneNumber: partyA,
      CallBackURL: callbackUrl,
      AccountReference: String(accountRef).slice(0, 12),
      TransactionDesc: isProd ? `Till ${partyB} Payment` : "SkylarkPOS Sandbox Test"
    };

    const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(stkPayload)
    });

    const stkData = await stkRes.json();
    if (!stkRes.ok || stkData.ResponseCode !== "0") {
      return res.status(400).json({
        error: stkData.errorMessage || stkData.ResponseDescription || "Failed to initiate STK Push.",
        details: stkData
      });
    }

    return res.status(200).json({
      ok: true,
      checkoutRequestId: stkData.CheckoutRequestID,
      merchantRequestId: stkData.MerchantRequestID,
      customerMessage: stkData.CustomerMessage
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "STK Push server error." });
  }
}
