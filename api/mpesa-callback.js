export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const stkCallback = req.body?.Body?.stkCallback;
    if (!stkCallback) {
      return res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    const {
      MerchantRequestID,
      CheckoutRequestID,
      ResultCode,
      ResultDesc,
      CallbackMetadata
    } = stkCallback;

    const meta = {};
    const items = CallbackMetadata?.Item || [];
    items.forEach(item => {
      if (item.Name) meta[item.Name] = item.Value;
    });

    // TODO: Save this record into your Firebase database (e.g. mpesa_payments/{CheckoutRequestID})
    // so app.js can detect ResultCode === 0 and MpesaReceiptNumber automatically.
    console.log("M-Pesa Callback:", {
      CheckoutRequestID,
      MerchantRequestID,
      ResultCode,
      ResultDesc,
      amount: meta.Amount,
      receipt: meta.MpesaReceiptNumber,
      phone: meta.PhoneNumber,
      transactionDate: meta.TransactionDate
    });

    return res.status(200).json({ ResultCode: 0, ResultDesc: "Success" });
  } catch (err) {
    return res.status(200).json({ ResultCode: 0, ResultDesc: "Received" });
  }
}
