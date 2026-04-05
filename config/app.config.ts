/**
 * Application configuration. Feature flags, limits, debounce timings.
 * Change behavior without touching feature code.
 */

export const appConfig = {
  /** Feature flags for gating half-built features. */
  features: {
    chatMode: true,
    wizardMode: true,
    imageGeneration: true,
    imageEditing: true,
    animations: false,
  },

  /** LLM defaults. */
  llm: {
    defaultTemperature: 0.7,
    defaultMaxTokens: 4096,
    optionCount: 3,
    repairPassMaxRetries: 2,
    requestTimeoutMs: 60_000,
  },

  /** Image generation. */
  imagen: {
    maxConcurrentJobs: 2,
    defaultWidth: 512,
    defaultHeight: 512,
    maxDimension: 4096,
    minDimension: 64,
    maxFileSizeBytes: 10 * 1024 * 1024,
    supportedFormats: ['image/png', 'image/jpeg', 'image/webp'] as const,
  },

  /** Validation timing. */
  validation: {
    liveDebounceMs: 500,
    maxUndoSteps: 50,
  },

  /** UI layout. */
  layout: {
    chatPanelWidth: 320,
    inspectorPanelWidth: 360,
    minimapWidth: 200,
    minimapHeight: 150,
  },
} as const;
