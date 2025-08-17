// backend/pages/api/goals.js
// Backend API for managing encrypted user goals

const { createClient } = require("@supabase/supabase-js");
const cryptoService = require("../../src/services/cryptoService");
const decryptService = require("../../src/services/decryptService");

// Database configuration
const getDatabaseConfig = () => {
  const isDemoMode = process.env.FORCE_DEMO_DB === "true";

  if (isDemoMode) {
    console.log("🎯 Goals API: Using DEMO database");
    return {
      url: process.env.DEMO_SUPABASE_URL || process.env.SUPABASE_URL,
      serviceKey:
        process.env.DEMO_SUPABASE_SERVICE_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY,
      environment: "demo",
    };
  }

  console.log("🎯 Goals API: Using PRODUCTION database");
  return {
    url: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    environment: "production",
  };
};

// Initialize Supabase client
const dbConfig = getDatabaseConfig();
const supabase = createClient(dbConfig.url, dbConfig.serviceKey);

export default async function handler(req, res) {
  // CORS headers - More permissive for development
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, *"
  );
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  try {
    switch (req.method) {
      case "GET":
        return await handleGetGoals(req, res);
      case "POST":
        return await handleCreateGoal(req, res);
      case "PUT":
        return await handleUpdateGoal(req, res);
      case "DELETE":
        return await handleDeleteGoal(req, res);
      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (error) {
    console.error("Goals API error:", error);
    return res
      .status(500)
      .json({ error: "Internal server error", details: error.message });
  }
}

async function handleGetGoals(req, res) {
  const { user_id } = req.query;

  if (!user_id) {
    return res.status(400).json({ error: "Missing user_id" });
  }

  console.log(
    `🎯 Getting goals for user: ${user_id} from ${dbConfig.environment} database`
  );

  try {
    const { data: goals, error } = await supabase
      .from("goals")
      .select("*")
      .eq("user_id", user_id)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    console.log(`🎯 Found ${goals?.length || 0} goals`);

    // Decrypt goals
    const decryptedGoals = await Promise.all(
      (goals || []).map(async (goal) => {
        try {
          // Decrypt goal title
          const decryptedTitle = decryptService.decryptEntry({
            encrypted_content: goal.encrypted_goal,
            content_iv: goal.goal_iv,
            encrypted_data_key: goal.encrypted_data_key,
            data_key_iv: goal.data_key_iv,
          });

          // Decrypt description if exists
          let decryptedDescription = "";
          if (goal.encrypted_description && goal.description_iv) {
            const decryptedDesc = decryptService.decryptEntry({
              encrypted_content: goal.encrypted_description,
              content_iv: goal.description_iv,
              encrypted_data_key: goal.encrypted_data_key,
              data_key_iv: goal.data_key_iv,
            });
            decryptedDescription = decryptedDesc.content;
          }

          // Decrypt progress (milestones/tiers) if exists
          let progress = null;
          if (goal.encrypted_progress && goal.progress_iv) {
            const decryptedProgress = decryptService.decryptEntry({
              encrypted_content: goal.encrypted_progress,
              content_iv: goal.progress_iv,
              encrypted_data_key: goal.encrypted_data_key,
              data_key_iv: goal.data_key_iv,
            });
            progress = JSON.parse(decryptedProgress.content);
          }

          return {
            id: goal.id,
            title: decryptedTitle.content,
            description: decryptedDescription,
            priority: goal.priority,
            status: goal.status,
            progress: progress,
            created_at: goal.created_at,
            updated_at: goal.updated_at,
          };
        } catch (err) {
          console.error("Error decrypting goal:", goal.id, err);
          return null;
        }
      })
    );

    // Filter out failed decryptions
    const validGoals = decryptedGoals.filter((goal) => goal !== null);

    console.log(`🎯 Successfully decrypted ${validGoals.length} goals`);

    return res.status(200).json({
      goals: validGoals,
      database: dbConfig.environment,
    });
  } catch (error) {
    console.error("Get goals error:", error);
    return res
      .status(500)
      .json({ error: "Failed to fetch goals", details: error.message });
  }
}

async function handleCreateGoal(req, res) {
  const { user_id, title, description, priority, milestones, tiers } = req.body;

  if (!user_id || !title) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  console.log(
    `🎯 Creating goal for user: ${user_id} in ${dbConfig.environment} database`
  );

  try {
    // Prepare progress data if provided
    let progressContent = null;
    if (tiers || milestones) {
      const progressObj = tiers
        ? { type: "tiers", data: tiers }
        : { type: "milestones", data: milestones };
      progressContent = JSON.stringify(progressObj);
    }

    // Encrypt all goal data
    const encryptedData = cryptoService.encryptEntry(
      title,
      description || null
    );

    // Handle progress encryption separately if exists
    let encryptedProgressData = null;
    if (progressContent) {
      // Use the same data key for progress
      const dataKey = decryptService.decryptDataKey(
        encryptedData.encrypted_data_key,
        encryptedData.data_key_iv
      );

      const progressEncryption = cryptoService.encryptText(
        progressContent,
        dataKey
      );
      encryptedProgressData = {
        encrypted_progress: progressEncryption.encryptedData,
        progress_iv: progressEncryption.iv,
      };
    }

    const { data, error } = await supabase
      .from("goals")
      .insert([
        {
          user_id,
          encrypted_goal: encryptedData.encrypted_content,
          goal_iv: encryptedData.content_iv,
          encrypted_description: encryptedData.encrypted_prompt,
          description_iv: encryptedData.prompt_iv,
          encrypted_progress: encryptedProgressData?.encrypted_progress || null,
          progress_iv: encryptedProgressData?.progress_iv || null,
          encrypted_data_key: encryptedData.encrypted_data_key,
          data_key_iv: encryptedData.data_key_iv,
          priority: priority || "medium",
          status: "active",
        },
      ])
      .select()
      .single();

    if (error) {
      throw error;
    }

    console.log(`🎯 Successfully created goal with ID: ${data.id}`);

    return res.status(201).json({
      goal: {
        id: data.id,
        title,
        description: description || "",
        priority: data.priority,
        status: data.status,
        progress: tiers
          ? { type: "tiers", data: tiers }
          : milestones
          ? { type: "milestones", data: milestones }
          : null,
        created_at: data.created_at,
      },
      database: dbConfig.environment,
    });
  } catch (error) {
    console.error("Create goal error:", error);
    return res
      .status(500)
      .json({ error: "Failed to create goal", details: error.message });
  }
}

async function handleUpdateGoal(req, res) {
  const {
    goal_id,
    user_id,
    title,
    description,
    priority,
    status,
    milestones,
    tiers,
  } = req.body;

  if (!goal_id || !user_id) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  console.log(
    `🎯 Updating goal ${goal_id} for user: ${user_id} in ${dbConfig.environment} database`
  );

  try {
    // Get existing goal to decrypt data key
    const { data: existing, error: fetchError } = await supabase
      .from("goals")
      .select("*")
      .eq("id", goal_id)
      .eq("user_id", user_id)
      .single();

    if (fetchError || !existing) {
      return res.status(404).json({ error: "Goal not found" });
    }

    // Decrypt existing data key
    const dataKey = decryptService.decryptDataKey(
      existing.encrypted_data_key,
      existing.data_key_iv
    );

    // Prepare update object
    const updateData = {
      updated_at: new Date().toISOString(),
    };

    if (title) {
      const encTitle = cryptoService.encryptText(title, dataKey);
      updateData.encrypted_goal = encTitle.encryptedData;
      updateData.goal_iv = encTitle.iv;
    }

    if (description !== undefined) {
      if (description) {
        const encDescription = cryptoService.encryptText(description, dataKey);
        updateData.encrypted_description = encDescription.encryptedData;
        updateData.description_iv = encDescription.iv;
      } else {
        updateData.encrypted_description = null;
        updateData.description_iv = null;
      }
    }

    if (priority) {
      updateData.priority = priority;
    }

    if (status) {
      updateData.status = status;
    }

    if (tiers || milestones) {
      const progressObj = tiers
        ? { type: "tiers", data: tiers }
        : { type: "milestones", data: milestones };
      const encProgress = cryptoService.encryptText(
        JSON.stringify(progressObj),
        dataKey
      );
      updateData.encrypted_progress = encProgress.encryptedData;
      updateData.progress_iv = encProgress.iv;
    }

    const { data, error } = await supabase
      .from("goals")
      .update(updateData)
      .eq("id", goal_id)
      .eq("user_id", user_id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    console.log(`🎯 Successfully updated goal ${goal_id}`);

    // Decrypt the updated goal for response
    const decryptedTitle = decryptService.decryptText(
      data.encrypted_goal,
      data.goal_iv,
      dataKey
    );

    let decryptedDescription = "";
    if (data.encrypted_description && data.description_iv) {
      decryptedDescription = decryptService.decryptText(
        data.encrypted_description,
        data.description_iv,
        dataKey
      );
    }

    let progress = null;
    if (data.encrypted_progress && data.progress_iv) {
      const progressJson = decryptService.decryptText(
        data.encrypted_progress,
        data.progress_iv,
        dataKey
      );
      progress = JSON.parse(progressJson);
    }

    return res.status(200).json({
      goal: {
        id: data.id,
        title: decryptedTitle,
        description: decryptedDescription,
        priority: data.priority,
        status: data.status,
        progress: progress,
        updated_at: data.updated_at,
      },
      database: dbConfig.environment,
    });
  } catch (error) {
    console.error("Update goal error:", error);
    return res
      .status(500)
      .json({ error: "Failed to update goal", details: error.message });
  }
}

async function handleDeleteGoal(req, res) {
  const { goal_id, user_id } = req.query;

  if (!goal_id || !user_id) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  console.log(
    `🎯 Deleting goal ${goal_id} for user: ${user_id} from ${dbConfig.environment} database`
  );

  try {
    // Delete the goal
    const { error } = await supabase
      .from("goals")
      .delete()
      .eq("id", goal_id)
      .eq("user_id", user_id);

    if (error) {
      throw error;
    }

    // Also remove any entry-goal relationships if table exists
    try {
      const { error: relationError } = await supabase
        .from("entry_goals")
        .delete()
        .eq("goal_id", goal_id)
        .eq("user_id", user_id);

      if (relationError) {
        console.error(
          "Warning: Failed to delete entry-goal relationships:",
          relationError
        );
      }
    } catch (e) {
      // Table might not exist in all environments
      console.log("Entry-goal relationships table not found or accessible");
    }

    console.log(`🎯 Successfully deleted goal ${goal_id}`);

    return res.status(200).json({
      message: "Goal deleted successfully",
      database: dbConfig.environment,
    });
  } catch (error) {
    console.error("Delete goal error:", error);
    return res
      .status(500)
      .json({ error: "Failed to delete goal", details: error.message });
  }
}
