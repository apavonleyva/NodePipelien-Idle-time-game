import { SCHEMA_VERSION } from '../VERSION';

/**
 * A migration function that transforms data from version N to version N+1.
 */
export interface Migration {
  fromVersion: number;
  toVersion: number;
  description: string;
  migrate: (data: unknown) => unknown;
}

/** Ordered list of migrations. Add new ones here as schema evolves. */
const migrations: Migration[] = [
  // Future migrations go here:
  // { fromVersion: 1, toVersion: 2, description: '...', migrate: (data) => ... },
];

/**
 * Run all applicable migrations to bring data from `fromVersion` to current.
 * Returns the migrated data and logs of applied migrations.
 */
export function runMigrations(
  data: unknown,
  fromVersion: number,
): { data: unknown; applied: string[] } {
  const applied: string[] = [];
  let current = data;
  let version = fromVersion;

  while (version < SCHEMA_VERSION) {
    const migration = migrations.find((m) => m.fromVersion === version);
    if (!migration) {
      throw new Error(
        `No migration path from version ${version} to ${version + 1}. ` +
        `Current schema version is ${SCHEMA_VERSION}.`,
      );
    }
    current = migration.migrate(current);
    applied.push(`v${migration.fromVersion} → v${migration.toVersion}: ${migration.description}`);
    version = migration.toVersion;
  }

  return { data: current, applied };
}
