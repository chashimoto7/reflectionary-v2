// backend /api/lib/database-config.js
// Database detection and configuration for batch jobs
import { createClient } from "@supabase/supabase-js";

// ====================================================================
// DATABASE DETECTION LOGIC
// ====================================================================

function getTargetDatabase() {
  // Check environment flags first
  if (process.env.VERCEL_ENV === "production") {
    // In production, check for demo flags
    if (process.env.FORCE_DEMO_DB === "true") {
      return "demo";
    }
    return "production";
  }

  // In development, check environment variables
  if (process.env.TARGET_DATABASE === "demo") {
    return "demo";
  }

  // Default to production for batch jobs
  return "production";
}

function getDatabaseConfig() {
  const targetDb = getTargetDatabase();

  if (targetDb === "demo") {
    console.log("🎭 BATCH JOBS: Using DEMO database");
    return {
      url: process.env.DEMO_SUPABASE_URL || process.env.SUPABASE_URL,
      serviceKey:
        process.env.DEMO_SUPABASE_SERVICE_KEY ||
        process.env.SUPABASE_SERVICE_KEY,
      isDemo: true,
      environment: "demo",
    };
  }

  console.log("🏠 BATCH JOBS: Using PRODUCTION database");
  return {
    url: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_KEY,
    isDemo: false,
    environment: "production",
  };
}

// ====================================================================
// SUPABASE CLIENT FACTORY
// ====================================================================

export function createDatabaseAwareSupabaseClient() {
  const config = getDatabaseConfig();

  if (!config.url || !config.serviceKey) {
    throw new Error(
      `Missing Supabase configuration for ${config.environment} database`
    );
  }

  const client = createClient(config.url, config.serviceKey);

  // Add metadata to client
  client._reflectionary_config = config;

  return client;
}

// ====================================================================
// BATCH JOB ENVIRONMENT SETUP
// ====================================================================

export function getBatchJobEnvironment() {
  const config = getDatabaseConfig();

  return {
    ...config,
    masterKey: config.isDemo
      ? process.env.DEMO_MASTER_DECRYPTION_KEY ||
        process.env.MASTER_DECRYPTION_KEY
      : process.env.MASTER_DECRYPTION_KEY,
    openaiKey: process.env.OPENAI_API_KEY,
    isDemoMode: config.isDemo,
  };
}

// ====================================================================
// LOGGING HELPERS
// ====================================================================

export function logDatabaseInfo(operation = "batch job") {
  const config = getDatabaseConfig();

  console.log(`
╭─────────────────────────────────────╮
│  ${operation.toUpperCase().padEnd(35)} │
│  Database: ${config.environment.toUpperCase().padEnd(27)} │
│  Mode: ${(config.isDemo ? "DEMO" : "PRODUCTION").padEnd(31)} │
│  URL: ${config.url.substring(0, 30).padEnd(32)} │
╰─────────────────────────────────────╯
  `);
}

// ====================================================================
// VALIDATION HELPERS
// ====================================================================

export function validateBatchEnvironment() {
  const env = getBatchJobEnvironment();

  const missing = [];
  if (!env.url) missing.push(`${env.environment.toUpperCase()}_SUPABASE_URL`);
  if (!env.serviceKey)
    missing.push(`${env.environment.toUpperCase()}_SUPABASE_SERVICE_KEY`);
  if (!env.masterKey) missing.push("MASTER_DECRYPTION_KEY");
  if (!env.openaiKey) missing.push("OPENAI_API_KEY");

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }

  return env;
}
