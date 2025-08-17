// pages/api/reflectionarian/preferences.js
const { createClient } = require("@supabase/supabase-js");
const cryptoService = require("../../../src/services/cryptoService");
const decryptService = require("../../../src/services/decryptService");

// ====================================================================
// DATABASE CONFIGURATION
// ====================================================================

function getDatabaseConfig() {
  const isDemoMode = process.env.FORCE_DEMO_DB === "true";

  if (isDemoMode) {
    console.log("🎭 Reflectionarian: Using DEMO database");
    return {
      url: process.env.DEMO_SUPABASE_URL || process.env.SUPABASE_URL,
      serviceKey:
        process.env.DEMO_SUPABASE_SERVICE_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY,
      isDemo: true,
      environment: "demo",
    };
  }

  console.log("🎭 Reflectionarian: Using PRODUCTION database");
  return {
    url: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    isDemo: false,
    environment: "production",
  };
}

// Initialize clients
const dbConfig = getDatabaseConfig();
const supabase = createClient(dbConfig.url, dbConfig.serviceKey);

export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "https://reflectionary.ca");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  try {
    if (req.method === "GET") {
      const { user_id } = req.query;

      if (!user_id) {
        return res.status(400).json({ error: "user_id is required" });
      }

      try {
        const { data: preferences, error } = await supabase
          .from("reflectionarian_preferences")
          .select("*")
          .eq("user_id", user_id)
          .single();

        if (error && error.code === "PGRST116") {
          // No preferences found - this is OK, return default structure
          return res.status(200).json({
            preferences: null,
            needs_onboarding: true,
            message: "No preferences found",
          });
        }

        if (error) {
          throw error;
        }

        // Convert database columns back to the format expected by frontend
        const formattedPreferences = {
          onboarding_completed: preferences.onboarding_completed,
          therapy_approach: preferences.therapy_approach,
          communication_style: preferences.preferred_tone, // Map preferred_tone to communication_style
          primary_focus: preferences.struggle_support,
          session_structure: preferences.tips_vs_reflection,
          voice_enabled: preferences.audio_enabled,
          weekly_reports: preferences.weekly_report_enabled,
          ttsVoice: preferences.voice_preference, // Add voice settings
          speechRate: preferences.speech_rate, // Add speech rate
          tier: "premium",
        };

        return res.status(200).json({ preferences: formattedPreferences });
      } catch (error) {
        console.error("Preferences error:", error);
        return res.status(500).json({ error: "Failed to load preferences" });
      }
    }

    if (req.method === "PUT") {
      // Handle voice settings updates specifically
      const { user_id, voice_preference, speech_rate } = req.body;

      if (!user_id) {
        return res.status(400).json({ error: "user_id is required" });
      }

      try {
        console.log("💾 Updating voice preferences:", { user_id, voice_preference, speech_rate });
        
        const updateData = {
          updated_at: new Date().toISOString(),
        };

        // Only update provided fields
        if (voice_preference !== undefined) {
          updateData.voice_preference = voice_preference;
        }
        if (speech_rate !== undefined) {
          updateData.speech_rate = speech_rate;
        }

        const { data, error } = await supabase
          .from("reflectionarian_preferences")
          .upsert({
            user_id,
            ...updateData,
          }, {
            onConflict: "user_id",
          })
          .select()
          .single();

        if (error) throw error;

        console.log("✅ Voice preferences updated successfully");

        return res.status(200).json({
          success: true,
          voice_preference: data.voice_preference,
          speech_rate: data.speech_rate,
        });
      } catch (error) {
        console.error("❌ Update voice preferences error:", error);
        return res.status(500).json({ error: "Failed to update voice preferences" });
      }
    }

    if (req.method === "POST") {
      const { user_id, preferences } = req.body;

      if (!user_id || !preferences) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      try {
        // Map frontend preferences to database columns
        const dbPreferences = {
          user_id,
          onboarding_completed: preferences.onboarding_completed || true,
          therapy_approach: preferences.therapy_approach,
          preferred_tone: preferences.communication_style, // Map communication_style to preferred_tone
          struggle_support: preferences.primary_focus,
          tips_vs_reflection: preferences.session_structure,
          audio_enabled: preferences.voice_enabled || true,
          weekly_report_enabled: preferences.weekly_reports || true,
          voice_preference: preferences.ttsVoice || preferences.voice_preference || 'nova', // Add voice settings
          speech_rate: preferences.speechRate || preferences.speech_rate || 1.0, // Add speech rate
          session_reminder_enabled: false, // Default
          updated_at: new Date().toISOString(),
        };

        const { data, error } = await supabase
          .from("reflectionarian_preferences")
          .upsert(dbPreferences, {
            onConflict: "user_id",
          })
          .select()
          .single();

        if (error) throw error;

        // Convert back to frontend format for response
        const formattedResponse = {
          onboarding_completed: data.onboarding_completed,
          therapy_approach: data.therapy_approach,
          communication_style: data.preferred_tone,
          primary_focus: data.struggle_support,
          session_structure: data.tips_vs_reflection,
          voice_enabled: data.audio_enabled,
          weekly_reports: data.weekly_report_enabled,
          ttsVoice: data.voice_preference, // Include voice settings in response
          speechRate: data.speech_rate, // Include speech rate in response
          tier: "premium",
        };

        return res.status(200).json({ preferences: formattedResponse });
      } catch (error) {
        console.error("Save preferences error:", error);
        return res.status(500).json({ error: "Failed to save preferences" });
      }
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    console.error("Preferences API error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}
