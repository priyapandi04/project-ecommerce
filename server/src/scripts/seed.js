import "dotenv/config";
import mongoose from "mongoose";
import { categories as storefrontCategories, products as storefrontProducts } from "../../../src/data/products.js";
import { connectToDatabase } from "../config/database.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

async function seedCatalog() {
  await connectToDatabase();
  const categoryIds = new Map();

  for (const [index, category] of storefrontCategories.entries()) {
    const slug = category.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const savedCategory = await Category.findOneAndUpdate(
      { slug },
      {
        $set: {
          name: category.name,
          description: category.detail,
          image: category.image,
          sortOrder: index,
          isActive: true,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
    categoryIds.set(category.name, savedCategory._id);
  }

  for (const product of storefrontProducts) {
    const imageAlt = product.imageAlt || product.name;
    await Product.findOneAndUpdate(
      { slug: product.id },
      {
        $set: {
          name: product.name,
          description: product.description,
          price: product.price,
          category: categoryIds.get(product.category),
          images: [{ url: product.image, alt: imageAlt }],
          inventory: 25,
          badge: product.badge,
          isFeatured: true,
          isActive: true,
          ratingAverage: product.rating,
          ratingCount: 1,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
  }

  console.info(
    `Seeded ${storefrontCategories.length} categories and ${storefrontProducts.length} products.`,
  );
}

seedCatalog()
  .catch((error) => {
    console.error("Catalog seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
