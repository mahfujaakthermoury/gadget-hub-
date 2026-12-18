import { connectToDatabase } from "../db.js";

export async function getProductsCollection() {
  const database = await connectToDatabase();
  return database.collection("products");
}

export async function getCategoriesCollection() {
  const database = await connectToDatabase();
  return database.collection("categories");
}
