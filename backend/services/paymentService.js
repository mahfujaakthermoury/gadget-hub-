export async function persistStripeCheckout({
  orders,
  payments,
  order,
  checkout,
  runTransaction,
}) {
  const now = new Date();
  await runTransaction(async (session) => {
    const updated = await orders.updateOne(
      { _id: order._id, paymentStatus: "pending" },
      { $set: { stripeSessionId: checkout.id, updatedAt: now } },
      { session },
    );
    if (!updated.matchedCount) return;

    await payments.updateOne(
      { provider: "stripe", providerSessionId: checkout.id },
      {
        $setOnInsert: {
          orderId: order._id,
          customerId: order.customerId,
          provider: "stripe",
          providerSessionId: checkout.id,
          providerPaymentId: null,
          amount: order.totalAmount,
          currency: (process.env.STRIPE_CURRENCY || "bdt").toLowerCase(),
          status: "pending",
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true, session },
    );
  });
}

export async function recordStripePayment({
  payments,
  order,
  checkout,
  status,
  session,
  occurredAt,
}) {
  const payment = {
    orderId: order._id,
    customerId: order.customerId,
    provider: "stripe",
    providerSessionId: checkout.id,
    providerPaymentId:
      typeof checkout.payment_intent === "string" ? checkout.payment_intent : null,
    amount: order.totalAmount,
    currency: (process.env.STRIPE_CURRENCY || "bdt").toLowerCase(),
    status,
    updatedAt: occurredAt,
  };
  if (status === "paid") payment.paidAt = occurredAt;
  if (status === "failed") payment.failedAt = occurredAt;

  await payments.updateOne(
    { provider: "stripe", providerSessionId: checkout.id },
    {
      $set: payment,
      $setOnInsert: { createdAt: occurredAt },
    },
    { upsert: true, session },
  );
}
