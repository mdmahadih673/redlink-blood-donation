import app from "./app.js";
import { connectToMongoDB } from "./config/db.js";

// npm run dev enables development-only features. Other starts default to production.
process.env.NODE_ENV ??= process.env.npm_lifecycle_event === "dev" ? "development" : "production";

const port = Number(process.env.PORT || 5000);

async function startServer() {
  await connectToMongoDB();

  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });
}

void startServer();
