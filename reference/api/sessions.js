// backend/pages/api/reflectionarian/sessions.js

import { createClient } from "@supabase/supabase-js";

// ====================================================================
// DATABASE CONFIGURATION
// ====================================================================

function getDatabaseConfig() {
  const isDemoMode = process.env.FORCE_DEMO_DB === "true";

  if (isDemoMode) {
    console.log("🎭 Reflectionarian Sessions: Using DEMO database");
    return {
      url: process.env.DEMO_SUPABASE_URL || process.env.SUPABASE_URL,
      serviceKey:
        process.env.DEMO_SUPABASE_SERVICE_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY,
      isDemo: true,
      environment: "demo",
    };
  }

  console.log("🎭 Reflectionarian Sessions: Using PRODUCTION database");
  return {
    url: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    isDemo: false,
    environment: "production",
  };
}

// Initialize client
const dbConfig = getDatabaseConfig();
const supabase = createClient(dbConfig.url, dbConfig.serviceKey);

export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,PUT,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // GET method for retrieving sessions
  if (req.method === "GET") {
    try {
      const { user_id, status, session_id } = req.query;

      if (!user_id) {
        return res.status(400).json({ error: "User ID is required" });
      }

      // If specific session requested
      if (session_id) {
        const { data: session, error } = await supabase
          .from("reflectionarian_sessions")
          .select("*")
          .eq("id", session_id)
          .eq("user_id", user_id)
          .single();

        if (error) {
          console.error("Session fetch error:", error);
          return res.status(404).json({ error: "Session not found" });
        }

        return res.status(200).json({ session });
      }

      // Otherwise, get all sessions for user
      let query = supabase
        .from("reflectionarian_sessions")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", { ascending: false });

      // Filter by status if provided
      if (status) {
        query = query.eq("status", status);
      }

      const { data: sessions, error } = await query;

      if (error) {
        console.error("Sessions fetch error:", error);
        return res.status(500).json({ error: "Failed to fetch sessions" });
      }

      return res.status(200).json({ sessions: sessions || [] });
    } catch (error) {
      console.error("GET sessions error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  }

  // POST method for creating new sessions
  if (req.method === "POST") {
    try {
      const { user_id, session_type, preferences, parent_session_id } =
        req.body;

      if (!user_id) {
        return res.status(400).json({ error: "User ID is required" });
      }

      // Create new session
      const sessionData = {
        user_id,
        session_title: `Reflection Session - ${new Date().toLocaleDateString()}`,
        session_type: session_type || "text",
        session_start: new Date().toISOString(),
        status: "active",
        message_count: 0,
        approach_used: preferences?.therapy_approach || "Integrative",
        parent_session_id: parent_session_id || null,
      };

      const { data: session, error } = await supabase
        .from("reflectionarian_sessions")
        .insert([sessionData])
        .select()
        .single();

      if (error) {
        console.error("Session creation error:", error);
        return res.status(500).json({ error: "Failed to create session" });
      }

      return res.status(201).json({ session });
    } catch (error) {
      console.error("POST session error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  }

  // PUT method for updating/ending sessions
  if (req.method === "PUT") {
    try {
      const { session_id } = req.query;
      const { status, user_id, messages, generate_ai_insights } = req.body;

      if (!session_id || !user_id) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      // Calculate duration
      const { data: existingSession } = await supabase
        .from("reflectionarian_sessions")
        .select("session_start")
        .eq("id", session_id)
        .single();

      let duration_minutes = null;
      if (existingSession?.session_start) {
        const start = new Date(existingSession.session_start);
        const end = new Date();
        duration_minutes = Math.round((end - start) / (1000 * 60));
      }

      // Update session status
      const { data: session, error: updateError } = await supabase
        .from("reflectionarian_sessions")
        .update({
          status: status || "completed",
          session_end: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          message_count: messages?.length || 0,
          duration_minutes,
        })
        .eq("id", session_id)
        .eq("user_id", user_id)
        .select()
        .single();

      if (updateError) {
        console.error("Session update error:", updateError);
        return res.status(500).json({ error: "Failed to update session" });
      }

      // Generate insights if requested
      let insights = null;
      if (generate_ai_insights && messages && messages.length > 0) {
        try {
          // Generate basic insights from messages
          insights = await generateSessionInsights(messages);

          // Store basic insights in the session record
          await supabase
            .from("reflectionarian_sessions")
            .update({
              session_summary: insights.sessionSummary,
              key_themes: insights.keyThemes,
              dominant_emotion: insights.emotionalJourney?.primaryEmotion,
              breakthrough_flagged: insights.breakthroughMoments?.length > 0,
            })
            .eq("id", session_id);

          console.log("Stored AI insights for reflection session:", session_id);
        } catch (insightError) {
          console.error("Insight generation error:", insightError);
          // Don't fail the whole request if insights fail
          insights = generateFallbackInsights(messages);
        }
      }

      return res.status(200).json({
        success: true,
        session,
        insights,
      });
    } catch (error) {
      console.error("Session update error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  }

  // DELETE method (optional - for cleaning up abandoned sessions)
  if (req.method === "DELETE") {
    try {
      const { session_id, user_id } = req.query;

      if (!session_id || !user_id) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const { error } = await supabase
        .from("reflectionarian_sessions")
        .delete()
        .eq("id", session_id)
        .eq("user_id", user_id);

      if (error) {
        console.error("Session deletion error:", error);
        return res.status(500).json({ error: "Failed to delete session" });
      }

      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("DELETE session error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

// Keep all the helper functions as they were...
async function generateSessionInsights(messages) {
  // Extract conversation data
  const userMessages = messages.filter((m) => m.role === "user");
  const totalMessages = messages.length;

  // Basic analysis
  const themes = extractThemes(messages);
  const emotions = analyzeEmotions(messages);

  return {
    sessionSummary: {
      duration: Math.max(5, Math.floor(totalMessages * 1.5)),
      messageCount: totalMessages,
      userMessageCount: userMessages.length,
      date: new Date().toLocaleDateString(),
    },
    keyThemes: themes,
    emotionalJourney: {
      primaryEmotion: emotions.primary || "Reflective",
      intensity: emotions.intensity || "Moderate",
      progression: emotions.progression || "Positive",
    },
    breakthroughMoments: extractBreakthroughs(messages),
    followUpSuggestions: [
      "What resonated most with you from our conversation?",
      "How can you apply today's insights to your daily life?",
      "What would you like to explore further next time?",
    ],
    nextSteps: [
      "Continue exploring the themes that emerged today",
      "Journal about the insights you gained",
      "Consider setting specific goals based on our conversation",
      "Schedule your next session within the next week",
    ],
  };
}

function extractThemes(messages) {
  const themes = ["Self-reflection", "Personal growth"];
  const conversationText = messages
    .map((m) => m.content)
    .join(" ")
    .toLowerCase();

  if (
    conversationText.includes("stress") ||
    conversationText.includes("anxious")
  ) {
    themes.push("Stress management");
  }
  if (
    conversationText.includes("relationship") ||
    conversationText.includes("family")
  ) {
    themes.push("Relationships");
  }
  if (
    conversationText.includes("work") ||
    conversationText.includes("career")
  ) {
    themes.push("Career development");
  }

  return themes.slice(0, 3);
}

function analyzeEmotions(messages) {
  const conversationText = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join(" ")
    .toLowerCase();

  let primary = "Thoughtful";
  let intensity = "Moderate";
  let progression = "Stable";

  if (
    conversationText.includes("happy") ||
    conversationText.includes("excited")
  ) {
    primary = "Positive";
    progression = "Upward";
  } else if (
    conversationText.includes("sad") ||
    conversationText.includes("difficult")
  ) {
    primary = "Processing";
    intensity = "High";
  }

  return { primary, intensity, progression };
}

function extractBreakthroughs(messages) {
  const breakthroughs = [];

  messages.forEach((message, index) => {
    if (message.role === "user") {
      const content = message.content.toLowerCase();
      if (
        content.includes("realize") ||
        content.includes("understand") ||
        content.includes("never thought") ||
        content.includes("makes sense")
      ) {
        breakthroughs.push({
          message:
            "You gained insight about " + content.substring(0, 50) + "...",
          timestamp: message.timestamp || new Date().toISOString(),
        });
      }
    }
  });

  return breakthroughs.slice(0, 2);
}

function generateFallbackInsights(messages) {
  return {
    sessionSummary: {
      duration: Math.max(5, Math.floor(messages.length * 1.5)),
      messageCount: messages.length,
      userMessageCount: messages.filter((m) => m.role === "user").length,
      date: new Date().toLocaleDateString(),
    },
    keyThemes: ["Self-reflection", "Personal growth", "Emotional awareness"],
    emotionalJourney: {
      primaryEmotion: "Thoughtful",
      intensity: "Moderate",
      progression: "Positive",
    },
    breakthroughMoments: [
      {
        message: "You showed great insight in exploring your thoughts today",
        timestamp: new Date().toISOString(),
      },
    ],
    followUpSuggestions: [
      "What resonated most with you from our conversation?",
      "How can you apply today's insights to your daily life?",
      "What would you like to explore further next time?",
    ],
    nextSteps: [
      "Continue exploring the themes that emerged today",
      "Journal about the insights you gained",
      "Consider setting specific goals based on our conversation",
      "Schedule your next session within the next week",
    ],
  };
}
