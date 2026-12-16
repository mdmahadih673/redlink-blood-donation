import { MongoClient } from 'mongodb';
import 'dotenv/config'

const client = new MongoClient(process.env.MONGODB_URL as string);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

