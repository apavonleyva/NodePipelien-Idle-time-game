/** Shared types for the Phase 8 export / import system */

export interface ExportResult {
  success: boolean
  errors: string[]
  warnings: string[]
  outputPath: string
  fileCount: number
}

export interface ImportResult {
  success: boolean
  errors: string[]
  entitiesLoaded: Record<string, number>
}

export interface ExportOptions {
  worldSlug: string
}

/** Per-serializer return shape */
export interface SerializerResult<T> {
  data: T | null
  errors: string[]
  warnings: string[]
}

/** What the server stores on disk per-world */
export interface WorldBibleFile {
  schemaVersion: string
  createdAt: number
  worldConcept: unknown
  config: unknown
  prompt: string
}

/** Payload sent to POST /api/export */
export interface ExportPayload {
  slug: string
  files: Record<string, string>   // filename → JSON string
}

/** Response from POST /api/export */
export interface ExportApiResponse {
  ok: boolean
  path: string
  fileCount: number
  error?: string
}

/** Payload sent to POST /api/import */
export interface ImportPayload {
  slug: string
}

/** Response from POST /api/import */
export interface ImportApiResponse {
  ok: boolean
  slug: string
  files: Record<string, unknown>  // filename → parsed JSON
  error?: string
}

/** Response from GET /api/export/slugs */
export interface SlugListApiResponse {
  slugs: string[]
}
