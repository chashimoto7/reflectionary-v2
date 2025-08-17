//backend / src/utils/supabaseClient.js

const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");
dotenv.config();

// Determine which database to use
const isDemoMode = process.env.FORCE_DEMO_DB === "true";

const supabaseUrl = isDemoMode
  ? process.env.DEMO_SUPABASE_URL || process.env.SUPABASE_URL
  : process.env.SUPABASE_URL;

const supabaseServiceKey = isDemoMode
  ? process.env.DEMO_SUPABASE_SERVICE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY
  : process.env.SUPABASE_SERVICE_ROLE_KEY;

// Log which database we're using (helpful for debugging)
if (isDemoMode) {
  console.log("🎭 BACKEND DEMO MODE: Using demo database");
  console.log("Demo URL:", supabaseUrl);
} else {
  console.log("🏠 BACKEND: Using production database");
}

// Validate configuration
if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing Supabase configuration:", {
    isDemoMode,
    hasUrl: !!supabaseUrl,
    hasKey: !!supabaseServiceKey,
  });
  throw new Error("Invalid Supabase configuration");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Add metadata to help identify which DB is being used
supabase._isDemoMode = isDemoMode;

module.exports = { supabase, isDemoMode };
