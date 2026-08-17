export const OPENAI_CONFIG = {
  model:
    process.env.OPENAI_MODEL ||
    'gpt-5-mini',

  maxOutputTokens: Number(
    process.env.OPENAI_MAX_OUTPUT_TOKENS ||
    500,
  ),

  temperature:
    process.env.OPENAI_TEMPERATURE !== undefined
      ? Number(process.env.OPENAI_TEMPERATURE)
      : undefined,

  maxConversationMessages: Number(
    process.env.OPENAI_MAX_CONVERSATION_MESSAGES ||
    30,
  ),

  // Retry configuration
  maxRetries: Number(
    process.env.OPENAI_MAX_RETRIES ||
    2,
  ),

  retryDelayMs: Number(
    process.env.OPENAI_RETRY_DELAY_MS ||
    1000,
  ),
};