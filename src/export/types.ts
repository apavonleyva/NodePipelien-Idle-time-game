/** Phase 8 — Import/Export shared types. */

export interface SerializerResult<T> {
  entityType: string;
  data: T[];
  count: number;
  errors: string[];
}

export interface ExportOptions {
  adventureSlug: string;
  includeImages?: boolean;
}

export interface ExportResult {
  ok: boolean;
  slug: string;
  entityCounts: Record<string, number>;
  errors: string[];
  timestamp: string;
}

export interface ImportResult {
  ok: boolean;
  slug: string;
  entityCounts: Record<string, number>;
  errors: string[];
  timestamp: string;
}
