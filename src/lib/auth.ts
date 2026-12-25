import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { isDemoEmail } from "./demo-accounts.mjs";
import { createMongoConnection } from "./mongo-connection.mjs";

const configuredAuthUrl =
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_AUTH_URL ||
  process.env.CLIENT_ORIGIN ||
  (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");

if (!configuredAuthUrl) {
  throw new Error("BETTER_AUTH_URL is required in production.");
}

const authBaseURL = new URL(configuredAuthUrl.split(",")[0].trim()).origin;

const mongoGlobal = globalThis as typeof globalThis & {
  redlinkMongoClient?: MongoClient;
  redlinkMongoConnection?: () => Promise<void>;
};

const client =
  mongoGlobal.redlinkMongoClient ??
  (mongoGlobal.redlinkMongoClient = new MongoClient(
    process.env.MONGODB_URL as string,
  ));
const connectMongo =
  mongoGlobal.redlinkMongoConnection ??
  (mongoGlobal.redlinkMongoConnection = createMongoConnection(() =>
    client.connect(),
  ));
const db = client.db(process.env.MONGODB_NAME as string);

export const ensureAuthDatabaseConnection = connectMongo;

export const auth = betterAuth({
  baseURL: authBaseURL,
  emailAndPassword: {
    enabled: true,
  },
  account: {
    accountLinking: {
      requireLocalEmailVerified: true,
    },
  },
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  database: mongodbAdapter(db, {
    client,
    usePlural: true,
  }),
  plugins: [
    jwt({
      schema: {
        jwks: { modelName: "jwk" },
      },
      jwt: {
        issuer: authBaseURL,
        audience: authBaseURL,
        expirationTime: "15m",
        definePayload: ({ user }) => ({ role: user.role }),
      },
    }),
  ],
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
        required: false,
        defaultValue: "",
      },
      district: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      upazila: {
        type: "string",
        required: false,
        defaultValue: "",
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
    user: {
      create: {
        before: async (user) => {
          if (user.image?.startsWith("data:")) {
            throw new APIError("BAD_REQUEST", {
              message: "Upload your avatar before creating your account.",
            });
          }
          if (process.env.NODE_ENV !== "development" && isDemoEmail(user.email)) {
            throw new APIError("FORBIDDEN", { message: "Demo accounts are unavailable" });
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const userId = String(session.userId);
          const filters = ObjectId.isValid(userId)
            ? [{ _id: new ObjectId(userId) }, { id: userId }]
            : [{ id: userId }];
          const user = await db
            .collection<{ id?: string; status?: string; email?: string }>("users")
            .findOne({ $or: filters });
          if (process.env.NODE_ENV !== "development" && isDemoEmail(user?.email)) {
            throw new APIError("FORBIDDEN", { message: "Demo accounts are unavailable" });
          }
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
