import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import { connectToDatabase } from "./config/database.js";

const port = Number(process.env.PORT) || 5000;
let httpServer;

async function startServer() {
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
  ) {
    throw new Error("JWT_SECRET must be at least 32 characters in production.");
  }

  if (process.env.MONGODB_URI?.trim()) {
    await connectToDatabase();
    console.info("Connected to MongoDB.");
  } else if (process.env.NODE_ENV === "production") {
    throw new Error("MONGODB_URI is required in production.");
  } else {
    console.warn("MONGODB_URI is not set; database-backed routes will return 503.");
  }

  httpServer = app.listen(port, () => {
    console.info(`Morrow API listening on port ${port}.`);
  });
}

async function shutDown(signal) {
  console.info(`${signal} received; closing the API.`);
  if (httpServer) {
    await new Promise((resolve, reject) => {
      httpServer.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await mongoose.disconnect();
}

process.on("SIGINT", () => {
  shutDown("SIGINT").catch((error) => {
    console.error("Failed to shut down cleanly:", error);
    process.exitCode = 1;
  });
});
process.on("SIGTERM", () => {
  shutDown("SIGTERM").catch((error) => {
    console.error("Failed to shut down cleanly:", error);
    process.exitCode = 1;
  });
});

startServer().catch((error) => {
  console.error("Failed to start the API:", error);
  process.exitCode = 1;
});
