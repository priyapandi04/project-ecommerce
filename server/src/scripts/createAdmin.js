import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectToDatabase } from "../config/database.js";
import User from "../models/User.js";

async function createOrUpdateAdmin() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password || password.length < 16) {
    throw new Error(
      "Set ADMIN_NAME, ADMIN_EMAIL, and an ADMIN_PASSWORD of at least 16 characters before running this script.",
    );
  }

  await connectToDatabase();
  const existingAdmin = await User.findOne({ email });
  if (existingAdmin && existingAdmin.role !== "admin") {
    throw new Error("That email already belongs to a non-admin account.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  if (existingAdmin) {
    existingAdmin.name = name;
    existingAdmin.passwordHash = passwordHash;
    existingAdmin.isActive = true;
    existingAdmin.tokenVersion += 1;
    await existingAdmin.save();
    console.info("Updated the configured administrator account.");
    return;
  }

  await User.create({
    name,
    email,
    passwordHash,
    role: "admin",
  });
  console.info("Created the configured administrator account.");
}

createOrUpdateAdmin()
  .catch((error) => {
    console.error("Administrator setup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
