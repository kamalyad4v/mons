// seedRunwayProducts.js
// Idempotent seed script that inserts all 8 products from the "Try the Look — Runway"
// catalog into MongoDB without duplicating existing documents.

require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("./models/Product");

const ASSET_BASE = "https://reel-ref-try-the-look.vercel.app/assets";
const SHOE_SIZES = ["40", "41", "42", "43", "44", "45", "46"];
const APPAREL_SIZES = ["S", "L", "M", "XL"]; // Exact store order from catalog

const makeSizes = (list, stock = 10) => list.map((size) => ({ size, stock }));

const RUNWAY_PRODUCTS = [
  {
    name: "Air Jordan 12 Retro",
    description: "MONS — From the original lookbook",
    category: "shoes",
    price: 149,
    sizes: makeSizes(SHOE_SIZES),
    images: [`${ASSET_BASE}/source-tatum-5-orbit-copy.webp`],
  },
  {
    name: "Tshirt",
    description: "MONS — From the original lookbook",
    category: "apparel",
    price: 199,
    sizes: makeSizes(APPAREL_SIZES),
    images: [`${ASSET_BASE}/source-tshirt.webp`],
  },
  {
    name: "Sweatshirt",
    description: "MONS — From the original lookbook",
    category: "apparel",
    price: 199,
    sizes: makeSizes(APPAREL_SIZES),
    images: [`${ASSET_BASE}/source-sweatshirt.webp`],
  },
  {
    name: "Tatum 5 Orbit",
    description: "MONS — From the original lookbook",
    category: "shoes",
    price: 149,
    sizes: makeSizes(SHOE_SIZES),
    images: [`${ASSET_BASE}/source-tatum-5-orbit.webp`],
  },
  {
    name: "Hoodie Black",
    description: "MONS — From the original lookbook",
    category: "apparel",
    price: 199,
    sizes: makeSizes(APPAREL_SIZES),
    images: [`${ASSET_BASE}/source-hoodie-black.webp`],
  },
  {
    name: "Sweatshirt Plus",
    description: "MONS — From the original lookbook",
    category: "apparel",
    price: 199,
    sizes: makeSizes(APPAREL_SIZES),
    images: [`${ASSET_BASE}/source-sweatshirt-plus.webp`],
  },
  {
    name: "Hoodie",
    description: "MONS — From the original lookbook",
    category: "apparel",
    price: 199,
    sizes: makeSizes(APPAREL_SIZES),
    images: [`${ASSET_BASE}/source-hoodie.webp`],
  },
  {
    name: "Luka 5",
    description: "MONS — From the original lookbook",
    category: "shoes",
    price: 149,
    sizes: makeSizes(SHOE_SIZES),
    images: [`${ASSET_BASE}/source-air-jordan-12-retro-copy.webp`],
  },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  let inserted = 0;
  let skipped = 0;

  for (const item of RUNWAY_PRODUCTS) {
    const exists = await Product.findOne({ name: item.name });
    if (exists) {
      skipped++;
    } else {
      await Product.create(item);
      inserted++;
    }
  }

  const total = await Product.countDocuments();
  console.log(`SEED_DONE: inserted=${inserted}, skipped=${skipped}, totalInDB=${total}`);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error("SEED_ERROR:", err.message);
  process.exit(1);
});
