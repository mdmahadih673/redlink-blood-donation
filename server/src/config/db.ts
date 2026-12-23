import { MongoClient } from "mongodb";
import { getMongoConfig } from "./env.js";

const mongoConfig = getMongoConfig();
const client = new MongoClient(mongoConfig.url);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err);
    throw err;
  }
}

const usersSchema = client.db(mongoConfig.name);

export default usersSchema;
