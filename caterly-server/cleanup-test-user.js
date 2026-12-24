/** Removes the audit E2E test user (and their sessions/accounts) from Atlas. */
import "dotenv/config";
import mongoose from "mongoose";

const email = process.argv[2];
if (!email) {
  console.error("usage: node cleanup-test-user.js <email>");
  process.exit(1);
}

await mongoose.connect(
  process.env.DB_URI,
  process.env.DB_NAME ? { dbName: process.env.DB_NAME } : undefined
);
const db = mongoose.connection.db;
const user = await db.collection("user").findOne({ email });
if (!user) {
  console.log(`no user found for ${email}`);
} else {
  const b = await db.collection("bookings").deleteMany({ customerId: user._id });
  const s = await db.collection("session").deleteMany({ userId: user._id });
  const a = await db.collection("account").deleteMany({ userId: user._id });
  const u = await db.collection("user").deleteOne({ _id: user._id });
  console.log(`deleted user=${u.deletedCount} sessions=${s.deletedCount} accounts=${a.deletedCount} bookings=${b.deletedCount}`);
}
await mongoose.disconnect();
