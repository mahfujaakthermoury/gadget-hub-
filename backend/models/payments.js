import { connectToDatabase } from "../db.js";

let collection;
let indexesPromise;

export async function getPaymentsCollection() {
  const database = await connectToDatabase();
  collection ??= database.collection("payments");

  if (!indexesPromise) {
    indexesPromise = Promise.all([
      collection.createIndex(
        { orderId: 1, createdAt: -1 },
        { name: "payments_order_created" },
      ),
      collection.createIndex(
        { provider: 1, providerSessionId: 1 },
        {
          name: "payments_provider_session_unique",
          unique: true,
          partialFilterExpression: { providerSessionId: { $type: "string" } },
        },
      ),
    ]).catch((error) => {
      indexesPromise = undefined;
      throw error;
    });
  }

  await indexesPromise;
  return collection;
}
