// backend/src/services/cryptoService.js
// Unified encryption service for the entire application

const crypto = require("crypto");

class CryptoService {
  constructor() {
    this.algorithm = "aes-256-cbc";
    this.keyLength = 32; // 256 bits
    this.ivLength = 16; // 128 bits
  }

  // ====================================================================
  // DATABASE CONFIGURATION
  // ====================================================================

  getDatabaseConfig() {
    const isDemoMode = process.env.FORCE_DEMO_DB === "true";

    if (isDemoMode) {
      console.log("🔐 CryptoService: Using DEMO database configuration");
      return {
        masterKey:
          process.env.DEMO_MASTER_DECRYPTION_KEY ||
          process.env.MASTER_DECRYPTION_KEY ||
          process.env.MASTER_ENCRYPTION_KEY,
        environment: "demo",
      };
    }

    console.log("🔐 CryptoService: Using PRODUCTION database configuration");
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

  /**
   * Generate a new random data key
   * @returns {Buffer} 32-byte random key
   */
  generateDataKey() {
    return crypto.randomBytes(this.keyLength);
  }

  /**
   * Generate a random IV
   * @returns {Buffer} 16-byte random IV
   */
  generateIV() {
    return crypto.randomBytes(this.ivLength);
  }

  // ====================================================================
  // ENCRYPTION METHODS
  // ====================================================================

  /**
   * Encrypt text with a given key
   * @param {string} plainText - Text to encrypt
   * @param {Buffer} keyBuffer - 32-byte encryption key
   * @returns {Object} { encryptedData: base64, iv: base64 }
   */
  encryptText(plainText, keyBuffer) {
    if (!plainText || plainText.trim() === "") {
      return { encryptedData: "", iv: "" };
    }

    if (!Buffer.isBuffer(keyBuffer) || keyBuffer.length !== this.keyLength) {
      throw new Error(`Key must be a ${this.keyLength}-byte Buffer`);
    }

    const iv = this.generateIV();
    const cipher = crypto.createCipheriv(this.algorithm, keyBuffer, iv);

    let encrypted = cipher.update(plainText, "utf8", "base64");
    encrypted += cipher.final("base64");

    return {
      encryptedData: encrypted,
      iv: iv.toString("base64"),
    };
  }

  /**
   * Encrypt a data key with the master key
   * @param {Buffer} dataKeyBuffer - Data key to encrypt
   * @returns {Object} { encryptedData: base64, iv: base64 }
   */
  encryptDataKey(dataKeyBuffer) {
    if (
      !Buffer.isBuffer(dataKeyBuffer) ||
      dataKeyBuffer.length !== this.keyLength
    ) {
      throw new Error(`Data key must be a ${this.keyLength}-byte Buffer`);
    }

    const masterKey = this.getMasterKey();
    const iv = this.generateIV();
    const cipher = crypto.createCipheriv(this.algorithm, masterKey, iv);

    // Convert data key to base64 before encrypting (for consistency)
    const dataKeyBase64 = dataKeyBuffer.toString("base64");

    let encrypted = cipher.update(dataKeyBase64, "utf8", "base64");
    encrypted += cipher.final("base64");

    return {
      encryptedData: encrypted,
      iv: iv.toString("base64"),
    };
  }

  // ====================================================================
  // COMPLETE ENCRYPTION WORKFLOW
  // ====================================================================

  /**
   * Encrypt content with a new data key (complete workflow)
   * @param {string} content - Content to encrypt
   * @param {string} prompt - Optional prompt to encrypt
   * @returns {Object} All encryption data needed for storage
   */
  encryptEntry(content, prompt = null) {
    // Generate new data key
    const dataKey = this.generateDataKey();

    // Encrypt content
    const encryptedContent = this.encryptText(content, dataKey);

    // Encrypt prompt if provided
    let encryptedPrompt = null;
    let promptIv = null;
    if (prompt) {
      const promptEncryption = this.encryptText(prompt, dataKey);
      encryptedPrompt = promptEncryption.encryptedData;
      promptIv = promptEncryption.iv;
    }

    // Encrypt the data key
    const encryptedDataKey = this.encryptDataKey(dataKey);

    return {
      encrypted_content: encryptedContent.encryptedData,
      content_iv: encryptedContent.iv,
      encrypted_prompt: encryptedPrompt,
      prompt_iv: promptIv,
      encrypted_data_key: encryptedDataKey.encryptedData,
      data_key_iv: encryptedDataKey.iv,
    };
  }

  // ====================================================================
  // LOGGING AND DEBUGGING
  // ====================================================================

  /**
   * Log encryption operation details (for debugging)
   */
  logOperation(operation, details) {
    console.log(`🔐 CryptoService.${operation}:`, {
      timestamp: new Date().toISOString(),
      environment: this.getDatabaseConfig().environment,
      ...details,
    });
  }
}

// Export singleton instance
module.exports = new CryptoService();
