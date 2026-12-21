import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGODB_URL as string);
const db = client.db(process.env.MONGODB_NAME as string);

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
  },
  database: mongodbAdapter(db, {
    client,
    usePlural: true,
  }),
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
          const userId = String(session.userId);
          const filters = ObjectId.isValid(userId)
            ? [{ _id: new ObjectId(userId) }, { id: userId }]
            : [{ id: userId }];
          const user = await db
            .collection<{ id?: string; status?: string }>("users")
            .findOne({ $or: filters });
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
