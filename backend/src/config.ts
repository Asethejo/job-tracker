import "dotenv/config";

export const IS_PROD = process.env.NODE_ENV === "production";

if (IS_PROD && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error("JWT_SECRET must be set to a random string of at least 32 characters in production");
}

export const JWT_SECRET = process.env.JWT_SECRET ?? "dev-only-insecure-secret";
