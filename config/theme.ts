/**
 * Theme token definitions, mirroring the Idle Game's design system.
 * One file to rebrand the entire application.
 */

export const themeTokens = {
  bgBase: 'var(--game-bg-base)',
  bgSurface: 'var(--game-bg-surface)',
  bgElevated: 'var(--game-bg-elevated)',
  accent: 'var(--game-accent)',
  accentHover: 'var(--game-accent-hover)',
  textPrimary: 'var(--game-text-primary)',
  textSecondary: 'var(--game-text-secondary)',
  textMuted: 'var(--game-text-muted)',
  border: 'var(--game-border)',
  success: 'var(--game-success)',
  error: 'var(--game-error)',
  warning: 'var(--game-warning)',
  info: 'var(--game-info)',
  progress: 'var(--game-progress)',
} as const;

/** Node colors per layer. */
export const layerColors = {
  world: '#6366f1',     // indigo
  npc: '#10b981',       // emerald
  narrative: '#f59e0b', // amber
  quest: '#ef4444',     // red
} as const;

/** Node colors per narrative beat type. */
export const beatTypeColors: Record<string, string> = {
  problem: '#ef4444',
  investigation: '#3b82f6',
  discovery: '#8b5cf6',
  choice: '#f59e0b',
  consequence: '#f97316',
  climax: '#dc2626',
  resolution: '#10b981',
};
