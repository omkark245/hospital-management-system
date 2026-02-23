import dotenv from "dotenv";
import { createDatabaseIfMissing, getPool, initSchema } from "./db.js";

dotenv.config();

async function run() {
  await createDatabaseIfMissing();
  const pool = await getPool();
  await initSchema(pool);
  await pool.end();
  console.log("Database and tables initialized.");
}

run().catch((error) => {
  console.error("DB init failed:", error.message);
  process.exit(1);
});
