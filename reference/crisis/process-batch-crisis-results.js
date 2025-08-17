// backend /api/process-batch-crisis-results.js
// ====================================================================
// PROCESS BATCH CRISIS RESULTS - UPDATED
// Process OpenAI batch results and save crisis analysis to database
// Now works with new schema and prevents duplicate alerts
// ====================================================================

import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

// ====================================================================
// CONFIGURATION
// ====================================================================

const CONFIG = {
  ANALYSIS_VERSION: "crisis_v2.0",

  // Crisis thresholds for alert generation
  ALERT_THRESHOLDS: {
    IMMEDIATE: 8.0, // 8.0-10.0: Immediate concern
    ESCALATING: 6.0, // 6.0-7.9: Escalating patterns
    CONCERNING: 4.0, // 4.0-5.9: Concerning patterns
  },
};

// ====================================================================
// OPENAI & SUPABASE SETUP
// ====================================================================

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// ====================================================================
// RESULTS PROCESSING
// ====================================================================

async function getCrisisJobsToProcess() {
  const { data, error } = await supabase
    .from("batch_jobs")
    .select("*")
    .eq("job_type", "crisis_analysis")
    .eq("status", "processing")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch crisis jobs: ${error.message}`);
  }

  // Check OpenAI batch status for each job
  const jobsToProcess = [];

  for (const job of data || []) {
    try {
      const batch = await openai.batches.retrieve(job.metadata.batch_id);

      if (batch.status === "completed") {
        jobsToProcess.push({
          ...job,
          batch_id: job.metadata.batch_id,
          output_file_id: batch.output_file_id,
        });
      } else if (batch.status === "failed" || batch.status === "cancelled") {
        // Mark job as failed
        await supabase
          .from("batch_jobs")
          .update({
            status: "failed",
            completed_at: new Date().toISOString(),
            error_message: `Batch ${batch.status}: ${
              batch.errors?.data?.[0]?.message || "Unknown error"
            }`,
          })
          .eq("id", job.id);
      }
      // If still processing, skip for now
    } catch (error) {
      console.error(`Error checking batch ${job.metadata.batch_id}:`, error);
    }
  }

  return jobsToProcess;
}

async function downloadAndProcessCrisisResults(job) {
  try {
    console.log(`📥 Processing crisis job: ${job.batch_id}`);

    // Download results file
    const outputFile = await openai.files.content(job.output_file_id);
    const resultsText = await outputFile.text();
    const results = resultsText
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));

    console.log(`📊 Processing ${results.length} crisis analysis results`);

    let processed = 0;
    let failed = 0;
    let alertsCreated = 0;
    let alertsSuppressed = 0;

    // Process each result
    for (const result of results) {
      try {
        if (result.response?.body?.choices?.[0]?.message?.content) {
          const analysis = JSON.parse(
            result.response.body.choices[0].message.content
          );

          await processCrisisAnalysis(
            result.custom_id, // entry_id
            analysis
          );

          // Track alert creation
          if (analysis.crisis_score >= CONFIG.ALERT_THRESHOLDS.CONCERNING) {
            const alertCreated = await createOrUpdateCrisisAlert(
              result.custom_id,
              analysis
            );
            if (alertCreated) {
              alertsCreated++;
            } else {
              alertsSuppressed++;
            }
          }

          processed++;
        } else {
          console.error(`Invalid result format for ${result.custom_id}`);
          failed++;
        }
      } catch (error) {
        console.error(
          `Failed to process result for ${result.custom_id}:`,
          error
        );
        failed++;
      }
    }

    // Update job status
    await supabase
      .from("batch_jobs")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        metadata: {
          ...job.metadata,
          processed,
          failed,
          alerts_created: alertsCreated,
          alerts_suppressed: alertsSuppressed,
        },
      })
      .eq("id", job.id);

    console.log(
      `✅ Job ${job.batch_id} completed: ${processed} processed, ${failed} failed, ${alertsCreated} alerts created`
    );

    return { processed, failed, alertsCreated, alertsSuppressed };
  } catch (error) {
    console.error(`❌ Failed to process job ${job.batch_id}:`, error);

    // Mark job as failed
    await supabase
      .from("batch_jobs")
      .update({
        status: "failed",
        completed_at: new Date().toISOString(),
        error_message: error.message,
      })
      .eq("id", job.id);

    throw error;
  }
}

async function processCrisisAnalysis(entryId, analysis) {
  try {
    const crisisLevel = determineCrisisLevel(analysis.crisis_score);

    // Update journal entry with batch analysis results
    const { error } = await supabase
      .from("journal_entries")
      .update({
        crisis_analyzed_batch: true,
        crisis_score_batch: analysis.crisis_score,
        crisis_level_batch: crisisLevel,
        crisis_metadata: {
          batch_analysis: {
            confidence: analysis.confidence || 0,
            primary_concerns: analysis.primary_concerns || [],
            protective_factors: analysis.protective_factors || [],
            risk_indicators: analysis.risk_indicators || [],
            subtle_patterns: analysis.subtle_patterns || [],
            reasoning: analysis.reasoning,
            recommended_action: analysis.recommended_action || "none",
            urgency_markers: analysis.urgency_markers || [],
            analysis_version: CONFIG.ANALYSIS_VERSION,
            analyzed_at: new Date().toISOString(),
          },
        },
      })
      .eq("id", entryId);

    if (error) {
      throw error;
    }

    console.log(
      `✅ Processed batch analysis for entry ${entryId}: score=${analysis.crisis_score}, level=${crisisLevel}`
    );
  } catch (error) {
    console.error(
      `❌ Failed to save batch analysis for entry ${entryId}:`,
      error
    );
    throw error;
  }
}

function determineCrisisLevel(score) {
  if (score >= CONFIG.ALERT_THRESHOLDS.IMMEDIATE) return "immediate";
  if (score >= CONFIG.ALERT_THRESHOLDS.ESCALATING) return "escalating";
  if (score >= CONFIG.ALERT_THRESHOLDS.CONCERNING) return "concerning";
  return "monitoring";
}

async function createOrUpdateCrisisAlert(entryId, analysis) {
  try {
    // Get entry and user details
    const { data: entry, error: entryError } = await supabase
      .from("journal_entries")
      .select(
        "user_id, created_at, crisis_score_realtime, crisis_level_realtime"
      )
      .eq("id", entryId)
      .single();

    if (entryError || !entry) {
      throw new Error(`Entry ${entryId} not found`);
    }

    const crisisLevel = determineCrisisLevel(analysis.crisis_score);

    // Check if we should create this alert
    const shouldCreate = await shouldCreateBatchAlert(
      entry.user_id,
      entryId,
      crisisLevel,
      entry.crisis_level_realtime
    );

    if (!shouldCreate) {
      console.log(`⏭️ Alert suppressed for entry ${entryId}`);
      return false;
    }

    // Create crisis alert
    const alertData = {
      user_id: entry.user_id,
      entry_id: entryId,
      alert_type: "batch",
      crisis_level: crisisLevel,
      crisis_score: analysis.crisis_score,
      confidence_score: analysis.confidence || 0,
      detection_triggers: {
        primary_concerns: analysis.primary_concerns || [],
        risk_indicators: analysis.risk_indicators || [],
        urgency_markers: analysis.urgency_markers || [],
        subtle_patterns: analysis.subtle_patterns || [],
      },
      protective_factors: {
        factors: analysis.protective_factors || [],
        recommended_action: analysis.recommended_action || "none",
      },
      ai_reasoning: analysis.reasoning,
      detected_at: new Date().toISOString(),
    };

    const { data: alert, error: alertError } = await supabase
      .from("crisis_alerts")
      .insert([alertData])
      .select("id")
      .single();

    if (alertError) {
      // Check if it's a unique constraint violation
      if (alertError.code === "23505") {
        console.log(`⚠️ Alert already exists for entry ${entryId}`);
        return false;
      }
      throw alertError;
    }

    console.log(
      `🚨 Batch crisis alert created: ${alert.id} for user ${entry.user_id} (level: ${crisisLevel})`
    );

    return true;
  } catch (error) {
    console.error(
      `❌ Failed to create batch alert for entry ${entryId}:`,
      error
    );
    return false;
  }
}

async function shouldCreateBatchAlert(
  userId,
  entryId,
  batchLevel,
  realtimeLevel
) {
  try {
    // Don't create batch alert if real-time already caught it at same or higher level
    if (realtimeLevel) {
      const levels = ["immediate", "escalating", "concerning", "monitoring"];
      const realtimeIndex = levels.indexOf(realtimeLevel);
      const batchIndex = levels.indexOf(batchLevel);

      if (realtimeIndex <= batchIndex) {
        console.log(
          `Real-time already flagged at ${realtimeLevel}, batch found ${batchLevel}`
        );
        return false;
      }
    }

    // Check cooldown using the database function
    const { data: shouldSuppress, error } = await supabase.rpc(
      "should_suppress_crisis_alert",
      {
        p_user_id: userId,
        p_alert_level: batchLevel,
        p_alert_type: "batch",
      }
    );

    if (error) {
      console.error("Error checking suppression:", error);
      return false;
    }

    return !shouldSuppress;
  } catch (error) {
    console.error("Error in shouldCreateBatchAlert:", error);
    return false;
  }
}

// ====================================================================
// PATTERN DETECTION
// ====================================================================

async function checkAccumulatedPatterns() {
  console.log("🔍 Checking for accumulated crisis patterns...");

  try {
    // Get users with multiple concerning entries in past 2 weeks
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

    const { data: patterns } = await supabase
      .from("journal_entries")
      .select("user_id, crisis_score_batch, crisis_score_realtime")
      .gte("created_at", twoWeeksAgo.toISOString())
      .or("crisis_score_batch.gte.4,crisis_score_realtime.gte.4");

    if (!patterns || patterns.length === 0) {
      console.log("No concerning patterns found");
      return;
    }

    // Group by user
    const userPatterns = patterns.reduce((acc, entry) => {
      if (!acc[entry.user_id]) {
        acc[entry.user_id] = [];
      }
      acc[entry.user_id].push({
        score: entry.crisis_score_batch || entry.crisis_score_realtime || 0,
      });
      return acc;
    }, {});

    // Check each user for patterns
    for (const [userId, entries] of Object.entries(userPatterns)) {
      if (entries.length >= 3) {
        const avgScore =
          entries.reduce((sum, e) => sum + e.score, 0) / entries.length;

        if (avgScore >= 4.0) {
          await createPatternAlert(userId, entries, avgScore);
        }
      }
    }

    console.log(
      `✅ Pattern detection complete for ${
        Object.keys(userPatterns).length
      } users`
    );
  } catch (error) {
    console.error("❌ Pattern detection failed:", error);
  }
}

async function createPatternAlert(userId, entries, avgScore) {
  try {
    // Check if pattern alert should be created
    const { data: shouldSuppress } = await supabase.rpc(
      "should_suppress_crisis_alert",
      {
        p_user_id: userId,
        p_alert_level: "concerning",
        p_alert_type: "pattern",
      }
    );

    if (shouldSuppress) {
      console.log(`⏰ Pattern alert suppressed for user ${userId}`);
      return;
    }

    // Create or update pattern record
    const { error } = await supabase.from("crisis_patterns").upsert(
      {
        user_id: userId,
        pattern_type: "persistent_concerning_mood",
        pattern_strength: avgScore / 10,
        first_detected: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
        last_detected: new Date(),
        entry_count: entries.length,
        pattern_metadata: {
          average_score: avgScore,
          entry_scores: entries.map((e) => e.score),
        },
        alert_generated: true,
      },
      {
        onConflict: "user_id,pattern_type",
      }
    );

    if (!error) {
      console.log(
        `📊 Pattern alert created for user ${userId}: ${
          entries.length
        } concerning entries, avg score ${avgScore.toFixed(1)}`
      );
    }
  } catch (error) {
    console.error(`Failed to create pattern alert for user ${userId}:`, error);
  }
}

// ====================================================================
// MAIN HANDLER
// ====================================================================

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    console.log("==== Processing Crisis Batch Results ====");

    // Get completed jobs to process
    const jobs = await getCrisisJobsToProcess();

    if (jobs.length === 0) {
      console.log("No crisis jobs to process");

      // Still check for accumulated patterns
      await checkAccumulatedPatterns();

      return res.status(200).json({
        message: "No crisis analysis jobs to process",
        jobs_processed: 0,
        pattern_check: "completed",
      });
    }

    const processedJobs = [];

    // Process each completed job
    for (const job of jobs) {
      try {
        const result = await downloadAndProcessCrisisResults(job);
        processedJobs.push({
          batch_id: job.batch_id,
          ...result,
        });
      } catch (error) {
        console.error(
          `❌ Failed to process crisis job ${job.batch_id}:`,
          error
        );
        processedJobs.push({
          batch_id: job.batch_id,
          processed: 0,
          failed: 0,
          alertsCreated: 0,
          status: "error",
          error: error.message,
        });
      }
    }

    // Check for accumulated patterns after processing
    await checkAccumulatedPatterns();

    console.log("==== Crisis Batch Processing Complete ====");

    const totalProcessed = processedJobs.reduce(
      (sum, job) => sum + (job.processed || 0),
      0
    );
    const totalFailed = processedJobs.reduce(
      (sum, job) => sum + (job.failed || 0),
      0
    );
    const totalAlertsCreated = processedJobs.reduce(
      (sum, job) => sum + (job.alertsCreated || 0),
      0
    );

    return res.status(200).json({
      message: "Crisis batch processing completed",
      jobs_processed: processedJobs.length,
      entries_processed: totalProcessed,
      entries_failed: totalFailed,
      alerts_created: totalAlertsCreated,
      analysis_version: CONFIG.ANALYSIS_VERSION,
      processed_jobs: processedJobs,
      pattern_check: "completed",
    });
  } catch (error) {
    console.error("💥 Crisis batch processing error:", error);
    return res.status(500).json({
      error: "Crisis batch processing failed",
      details: error.message,
    });
  }
}
