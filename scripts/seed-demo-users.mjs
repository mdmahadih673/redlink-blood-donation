import { MongoClient, ObjectId } from "mongodb";
import { demoAccounts } from "../src/lib/demo-accounts.mjs";

// Run only against your development database. Existing accounts are never changed.
process.env.NODE_ENV ??= "development";
if (process.env.NODE_ENV !== "development") {
  throw new Error("Demo seeding is available only in development.");
}
if (!process.env.MONGODB_URL || !process.env.MONGODB_NAME) {
  throw new Error("MONGODB_URL and MONGODB_NAME are required.");
}

const client = new MongoClient(process.env.MONGODB_URL);
try {
  await client.connect();
  const users = client.db(process.env.MONGODB_NAME).collection("users");
  const { auth } = await import("../src/lib/auth.ts");
  for (const account of demoAccounts) {
    const existing = await users.findOne({ email: account.email });
    if (existing) {
      if (existing.role !== account.role || existing.status !== "active") {
        throw new Error(`Existing ${account.email} has an unexpected role or status; left unchanged.`);
      }
      console.log(`Skipped existing ${account.email}`);
      continue;
    }

    const { user } = await auth.api.signUpEmail({
      body: {
        name: account.name,
        email: account.email,
        password: account.password,
        bloodGroup: "O+",
        district: "Dhaka",
        upazila: "Savar",
      },
    });
    if (!ObjectId.isValid(user.id)) throw new Error("Unexpected new user ID.");
    // Only the account returned by this successful signup can be assigned a role.
    const result = await users.updateOne(
      { _id: new ObjectId(user.id), email: account.email, role: "donor", status: "active" },
      { $set: { role: account.role, status: "active" } },
    );
    if (result.matchedCount !== 1) throw new Error(`Could not assign role to ${account.email}.`);
    console.log(`Created ${account.email} (${account.role})`);
  }
} finally {
  await client.close();
}
// The Better Auth MongoDB client also owns a connection pool.
process.exit(0);
