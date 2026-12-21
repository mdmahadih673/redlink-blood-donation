import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import router from "./Route/index.js";
import { fundingController } from "./modules/fundings/fundings.controller.js";

const app: Express = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Stripe signs the original bytes, so this route must precede JSON parsing.
app.post("/api/v1/fundings/webhook", express.raw({ type: "application/json" }), fundingController.webhook);
app.use(express.json());

app.use("/api/v1/", router);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

export default app;
