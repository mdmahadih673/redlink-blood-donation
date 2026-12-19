import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError } from "better-auth/api";
import { ObjectId, type Filter } from "mongodb";
import db from "../config/db.js";
import { userSchema, type User } from "../modules/users/users.model.js";

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

async function findUserById(userId: string): Promise<User | null> {
  const filters: Filter<User>[] = [{ id: userId }];
  if (ObjectId.isValid(userId)) {
    filters.unshift({ _id: new ObjectId(userId) } as Filter<User>);
  }

  return userSchema.findOne({ $or: filters } as Filter<User>);
}

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    usePlural: true,
  }),
  basePath: "/api/auth",
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
  trustedOrigins: allowedOrigins,
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "donor",
        input: false,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
      bloodGroup: {
        type: "string",
        required: true,
      },
      district: {
        type: "string",
        required: true,
      },
      upazila: {
        type: "string",
        required: true,
      },
      lastDonationDate: {
        type: "date",
        required: false,
        defaultValue: null,
        input: false,
      },
      medicalHistory: {
        type: "string",
        required: false,
        defaultValue: null,
        input: false,
      },
      donationAvailability: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
      temporaryDeferralUntil: {
        type: "date",
        required: false,
        defaultValue: null,
        input: false,
      },
      emergencyContact: {
        type: "string",
        required: false,
        defaultValue: null,
        input: false,
      },
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const user = await findUserById(String(session.userId));
          if (user?.status === "blocked") {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been blocked",
            });
          }
        },
      },
    },
  },
});
