// backend/pages/api/save-entry.js
const { createClient } = require("@supabase/supabase-js");
const cryptoService = require("../../src/services/cryptoService");

// ====================================================================
// DATABASE SWITCHING LOGIC
// ====================================================================

function getDatabaseConfig() {
  const isDemoMode = process.env.FORCE_DEMO_DB === "true";

  if (isDemoMode) {
    console.log("🎭 SAVE-ENTRY: Using DEMO database");
    return {
      url: process.env.DEMO_SUPABASE_URL || process.env.SUPABASE_URL,
      serviceKey:
        process.env.DEMO_SUPABASE_SERVICE_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY,
      isDemo: true,
      environment: "demo",
    };
  }

  console.log("🏠 SAVE-ENTRY: Using PRODUCTION database");
  return {
    url: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    isDemo: false,
    environment: "production",
  };
}

// Create database-aware Supabase client
const dbConfig = getDatabaseConfig();
const supabase = createClient(dbConfig.url, dbConfig.serviceKey);

// ====================================================================
// HELPER FUNCTIONS
// ====================================================================

function countWords(html) {
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.split(" ").length : 0;
}

function analyzeCrisisPatterns(content) {
  const lowerContent = content.toLowerCase();
  const crisisKeywords = {
    high: [
      "kill myself",
      "end it all",
      "suicide",
      "want to die",
      "better off dead",
      "overdose",
      "self harm",
      "cutting myself",
    ],
    medium: [
      "hopeless",
      "worthless",
      "can't go on",
      "no point",
      "give up",
      "hate myself",
      "crisis",
      "breaking down",
    ],
    low: [
      "struggling",
      "anxious",
      "depressed",
      "overwhelmed",
      "stressed",
      "worried",
      "scared",
      "lonely",
    ],
  };

  let score = 0;
  let level = "none";
  const detectedKeywords = [];

  for (const [lvl, keywords] of Object.entries(crisisKeywords)) {
    for (const keyword of keywords) {
      if (lowerContent.includes(keyword)) {
        detectedKeywords.push(keyword);
        if (lvl === "high") {
          score = Math.max(score, 9);
          level = "high";
        } else if (lvl === "medium" && level !== "high") {
          score = Math.max(score, 6);
          level = "medium";
        } else if (lvl === "low" && level === "none") {
          score = Math.max(score, 3);
          level = "low";
        }
      }
    }
  }

  return {
    score,
    level,
    keywords: detectedKeywords,
    analyzed_at: new Date().toISOString(),
  };
}

// ====================================================================
// MAIN HANDLER
// ====================================================================

export default async function handler(req, res) {
  // CORS headers
  res.setHeader(
    "Access-Control-Allow-Origin",
    process.env.FRONTEND_URL || "https://reflectionary.ca"
  );
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const {
    user_id,
    content,
    prompt,
    is_follow_up,
    parent_entry_id,
    folder_id,
    starred,
    pinned,
    thread_id,
  } = req.body;

  console.log("📝 Save Entry Request:", {
    user_id,
    has_content: !!content,
    content_length: content?.length,
    has_prompt: !!prompt,
    is_follow_up,
    parent_entry_id,
    folder_id,
    environment: dbConfig.environment,
  });

  try {
    // Validate input
    if (!user_id || !content) {
      return res.status(400).json({
        error: "Missing required fields",
        details: { user_id: !!user_id, content: !!content },
      });
    }

    if (is_follow_up && !parent_entry_id) {
      console.error("❌ Follow-up missing parent_entry_id");
      return res.status(400).json({
        error: "Follow-up entries require parent_entry_id",
      });
    }

    console.log("🔐 Starting encryption process...");

    // Use the new crypto service to encrypt everything
    const encryptionResult = cryptoService.encryptEntry(content, prompt);

    // Count words and analyze for crisis patterns
    const word_count = countWords(content);
    const crisisAnalysis = analyzeCrisisPatterns(content);

    console.log("🔍 Crisis analysis complete:", {
      level: crisisAnalysis.level,
      score: crisisAnalysis.score,
    });

    // Prepare entry data
    const entryToInsert = {
      user_id,
      ...encryptionResult, // This includes all encrypted fields
      word_count,
      entry_type: "standard",
      is_follow_up: is_follow_up || false,
      parent_entry_id: parent_entry_id || null,
      folder_id: folder_id || null,
      starred: starred || false,
      pinned: pinned || false,
      crisis_analyzed_realtime: true,
      crisis_score_realtime: crisisAnalysis.score,
      crisis_level_realtime:
        crisisAnalysis.level !== "none" ? crisisAnalysis.level : null,
      crisis_metadata: {
        thread_id,
        entry_type: is_follow_up ? "follow_up" : "initial",
        keywords: crisisAnalysis.keywords,
        analyzed_at: crisisAnalysis.analyzed_at,
      },
    };

    console.log("💾 Inserting entry into database...");

    const { data, error } = await supabase
      .from("journal_entries")
      .insert([entryToInsert])
      .select()
      .single();

    if (error) {
      console.error("❌ Database insert error:", error);
      return res.status(500).json({
        error: "Failed to save entry",
        details: error.message,
      });
    }

    console.log("✅ Entry saved successfully:", {
      id: data.id,
      word_count: data.word_count,
      encrypted: true,
      environment: dbConfig.environment,
    });

    // Return sanitized response (no decrypted content)
    res.status(200).json({
      success: true,
      entry: {
        id: data.id,
        created_at: data.created_at,
        word_count: data.word_count,
        is_follow_up: data.is_follow_up,
        parent_entry_id: data.parent_entry_id,
        folder_id: data.folder_id,
        starred: data.starred,
        pinned: data.pinned,
        crisis_analyzed: data.crisis_analyzed_realtime,
        crisis_level: data.crisis_level_realtime,
      },
    });
  } catch (error) {
    console.error("❌ Error saving entry:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error.message,
    });
  }
}
