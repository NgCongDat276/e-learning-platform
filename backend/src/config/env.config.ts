import dotenv from "dotenv";

dotenv.config();

export const envConfig = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 5000,
  DATABASE_URL: process.env.DATABASE_URL || "",

  //JWT
  JWT: {
    ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || "access_secret_key_default",
    REFRESH_SECRET:
      process.env.JWT_REFRESH_SECRET || "refresh_secret_key_default",
    ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || "1h",
    REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  },

  // Cloudflare R2 Storage
  R2: {
    ACCOUNT_ID: process.env.R2_ACCOUNT_ID || "",
    ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID || "",
    SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY || "",
    BUCKET_NAME: process.env.R2_BUCKET_NAME || "elearning-platform-storage",
    PUBLIC_URL: process.env.R2_PUBLIC_URL || "",
  },

  // PayOS Payment Gateway & Frontend URL
  PAYOS: {
    CLIENT_ID: process.env.PAYOS_CLIENT_ID || "",
    API_KEY: process.env.PAYOS_API_KEY || "",
    CHECKSUM_KEY: process.env.PAYOS_CHECKSUM_KEY || "",
  },
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",

  AI: {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
    GEMINI_CHAT_MODEL: process.env.GEMINI_CHAT_MODEL || "gemini-2.5-flash",
    GEMINI_EMBEDDING_MODEL:
      process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",
    EMBEDDING_DIMENSIONS: Number(process.env.AI_EMBEDDING_DIMENSIONS) || 768,
    GROQ_API_KEY: process.env.GROQ_API_KEY || "",
    GROQ_WHISPER_MODEL:
      process.env.GROQ_WHISPER_MODEL || "whisper-large-v3-turbo",
    MAX_QUESTIONS_PER_MINUTE:
      Number(process.env.AI_MAX_QUESTIONS_PER_MINUTE) || 15,
  },
} as const;

/**
 * Parse comma-separated FRONTEND_URL values into normalized origin strings.
 */
export function getAllowedOrigins(): string[] {
  return envConfig.FRONTEND_URL.split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}
