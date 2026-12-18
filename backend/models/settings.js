import { connectToDatabase } from "../db.js";

export async function getSettingsCollection() {
  const database = await connectToDatabase();
  return database.collection("settings");
}

export async function getAdminLogsCollection() {
  const database = await connectToDatabase();
  return database.collection("adminLogs");
}
