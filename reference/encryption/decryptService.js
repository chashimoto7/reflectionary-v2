// backend/src/services/decryptService.js
// Unified decryption service for the entire application

const crypto = require("crypto");

class DecryptService {
  constructor() {
    this.algorithm = "aes-256-cbc";
    this.keyLength = 32; // 256 bits
  }

  // ====================================================================
  // DATABASE CONFIGURATION
  // ====================================================================

  getDatabaseConfig() {
    const isDemoMode = process.env.FORCE_DEMO_DB === "true";

    if (isDemoMode) {
      console.log("🔓 DecryptService: Using DEMO database configuration");
      return {
        masterKey:
          process.env.DEMO_MASTER_DECRYPTION_KEY ||
          process.env.MASTER_DECRYPTION_KEY ||
          process.env.MASTER_ENCRYPTION_KEY,
        environment: "demo",
      };
    }

    console.log("🔓 DecryptService: Using PRODUCTION database configuration");
    return {
      masterKey:
        process.env.MASTER_DECRYPTION_KEY || process.env.MASTER_ENCRYPTION_KEY,
      environment: "production",
    };
  }

  // ====================================================================
  // KEY MANAGEMENT
  // ====================================================================

  /**
   * Get the master key from environment variables
   * @returns {Buffer} Master key as Buffer
   */
  getMasterKey() {
    const config = this.getDatabaseConfig();
    const masterKeyHex = config.masterKey;

    if (!masterKeyHex || masterKeyHex.length !== 64) {
      throw new Error(
        `Master key must be 64 hex characters (32 bytes). Got: ${
          masterKeyHex?.length || 0
        } chars`
      );
    }

    return Buffer.from(masterKeyHex, "hex");
  }

  // ====================================================================
  // DECRYPTION METHODS
  // ====================================================================

  /**
   * Decrypt text with a given key
   * @param {string} encryptedBase64 - Encrypted text in base64
   * @param {string} ivBase64 - IV in base64
   * @param {Buffer} keyBuffer - 32-byte decryption key
   * @returns {string} Decrypted plain text
   */
  decryptText(encryptedBase64, ivBase64, keyBuffer) {
    if (!encryptedBase64 || encryptedBase64 === "") {
      return "";
    }

    if (!Buffer.isBuffer(keyBuffer) || keyBuffer.length !== this.keyLength) {
      throw new Error(
        `Key must be a ${this.keyLength}-byte Buffer, got ${
          keyBuffer?.length || 0
        } bytes`
      );
    }

    try {
      const encryptedBuffer = Buffer.from(encryptedBase64, "base64");
      const ivBuffer = Buffer.from(ivBase64, "base64");

      const decipher = crypto.createDecipheriv(
        this.algorithm,
        keyBuffer,
        ivBuffer
      );

      let decrypted = decipher.update(encryptedBuffer, undefined, "utf8");
      decrypted += decipher.final("utf8");

      return decrypted;
    } catch (error) {
      console.error("🔓 DecryptService.decryptText error:", error.message);
      throw new Error(`Decryption failed: ${error.message}`);
    }
  }

  /**
   * Decrypt a data key with the master key
   * @param {string} encryptedDataKeyBase64 - Encrypted data key in base64
   * @param {string} dataKeyIvBase64 - Data key IV in base64
   * @returns {Buffer} Decrypted data key as Buffer
   */
  decryptDataKey(encryptedDataKeyBase64, dataKeyIvBase64) {
    const masterKey = this.getMasterKey();

    try {
      const encryptedBuffer = Buffer.from(encryptedDataKeyBase64, "base64");
      const ivBuffer = Buffer.from(dataKeyIvBase64, "base64");

      const decipher = crypto.createDecipheriv(
        this.algorithm,
        masterKey,
        ivBuffer
      );

      let decrypted = decipher.update(encryptedBuffer, undefined, "utf8");
      decrypted += decipher.final("utf8");

      // The decrypted result is the data key in base64 format
      const dataKeyBuffer = Buffer.from(decrypted, "base64");

      if (dataKeyBuffer.length !== this.keyLength) {
        throw new Error(
          `Decrypted data key must be ${this.keyLength} bytes, got ${dataKeyBuffer.length} bytes`
        );
      }

      return dataKeyBuffer;
    } catch (error) {
      console.error("🔓 DecryptService.decryptDataKey error:", error.message);
      throw new Error(`Data key decryption failed: ${error.message}`);
    }
  }

  // ====================================================================
  // COMPLETE DECRYPTION WORKFLOW
  // ====================================================================

  /**
   * Decrypt a complete journal entry
   * @param {Object} entry - Database entry with encrypted fields
   * @returns {Object} Decrypted content and prompt
   */
  decryptEntry(entry) {
    try {
      // First decrypt the data key
      const dataKey = this.decryptDataKey(
        entry.encrypted_data_key,
        entry.data_key_iv
      );

      // Decrypt content
      const content = this.decryptText(
        entry.encrypted_content,
        entry.content_iv,
        dataKey
      );

      // Decrypt prompt if it exists
      let prompt = null;
      if (entry.encrypted_prompt && entry.prompt_iv) {
        prompt = this.decryptText(
          entry.encrypted_prompt,
          entry.prompt_iv,
          dataKey
        );
      }

      return {
        content,
        prompt,
        decrypted_at: new Date().toISOString(),
      };
    } catch (error) {
      console.error("🔓 DecryptService.decryptEntry error:", {
        entry_id: entry.id,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Decrypt only the content field (for backward compatibility)
   * @param {Object} entry - Database entry with encrypted fields
   * @returns {string} Decrypted content only
   */
  decryptContent(entry) {
    const decrypted = this.decryptEntry(entry);
    return decrypted.content;
  }

  decryptFollowUps(encryptedFollowUps, followUpsIv, dataKey) {
    if (!encryptedFollowUps || encryptedFollowUps === "") {
      return [];
    }

    try {
      // Decrypt the follow-ups JSON string
      const followUpsJson = this.decryptText(
        encryptedFollowUps,
        followUpsIv,
        dataKey
      );

      // Parse the JSON to get the array of follow-ups
      const followUps = JSON.parse(followUpsJson);

      // Return the array with properly named properties for frontend
      return followUps.map((followUp, index) => ({
        decryptedQuestion: followUp.question || followUp.prompt || "",
        decryptedResponse: followUp.response || followUp.answer || "",
        index: index,
      }));
    } catch (error) {
      console.error("🔓 DecryptService.decryptFollowUps error:", error.message);
      return [];
    }
  }

  // ====================================================================
  // BATCH OPERATIONS
  // ====================================================================

  /**
   * Decrypt multiple entries
   * @param {Array} entries - Array of encrypted entries
   * @returns {Array} Array of decrypted entries
   */
  decryptBatch(entries) {
    const results = [];

    for (const entry of entries) {
      try {
        const decrypted = this.decryptEntry(entry);
        results.push({
          id: entry.id,
          ...decrypted,
          success: true,
        });
      } catch (error) {
        console.error(`🔓 Failed to decrypt entry ${entry.id}:`, error.message);
        results.push({
          id: entry.id,
          content: null,
          prompt: null,
          success: false,
          error: error.message,
        });
      }
    }

    return results;
  }

  // ====================================================================
  // LOGGING AND DEBUGGING
  // ====================================================================

  /**
   * Log decryption operation details (for debugging)
   */
  logOperation(operation, details) {
    console.log(`🔓 DecryptService.${operation}:`, {
      timestamp: new Date().toISOString(),
      environment: this.getDatabaseConfig().environment,
      ...details,
    });
  }
}

// Export singleton instance
module.exports = new DecryptService();
