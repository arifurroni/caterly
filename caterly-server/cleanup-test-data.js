/** Cleanup helper for audit test data. Usage: node cleanup-test-data.js <collection> <field> <value> */
import "dotenv/config";
import mongoose from "mongoose";

const [collection, field, value] = process.argv.slice(2);
if (!collection || !field || !value) {
  console.error("usage: node cleanup-test-data.js <collection> <field> <value>");
  process.exit(1);
}

await mongoose.connect(
  process.env.DB_URI,
  process.env.DB_NAME ? { dbName: process.env.DB_NAME } : undefined
);
const result = await mongoose.connection.collection(collection).deleteMany({ [field]: value });
console.log(`deleted ${result.deletedCount} doc(s) from ${collection} where ${field}=${value}`);
await mongoose.disconnect();
