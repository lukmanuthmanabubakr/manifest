// Points the app at a separate test database and queue, with safe fake keys.
try {
  process.loadEnvFile("../.env");
} catch {
  // no .env file, rely on real environment
}

const db = new URL(process.env.DATABASE_URL!);
db.pathname = "/manifest_test";
const redis = new URL(process.env.REDIS_URL!);
redis.pathname = "/1";

process.env.DATABASE_URL = db.toString();
process.env.REDIS_URL = redis.toString();
process.env.API_KEY = "test-key";
process.env.GEMINI_API_KEY = "test-no-calls";
delete process.env.WEBHOOK_URL;
delete process.env.WEBHOOK_SECRET;