/** XP curve calculations for skills and leveling */

export function xpForLevel(level: number, baseXp: number, exponent: number): number {
  if (level <= 1) return 0
  return Math.floor(baseXp * Math.pow(level - 1, exponent))
}

export function xpForNextLevel(currentLevel: number, baseXp: number, exponent: number): number {
  return xpForLevel(currentLevel + 1, baseXp, exponent)
}

export function levelFromXp(totalXp: number, baseXp: number, exponent: number): number {
  let level = 1
  let xpNeeded = 0
  while (true) {
    xpNeeded = xpForLevel(level + 1, baseXp, exponent)
    if (totalXp < xpNeeded) return level
    level++
    if (level > 999) return 999
  }
}

export function xpProgress(currentXp: number, currentLevel: number, baseXp: number, exponent: number): number {
  const currentLevelXp = xpForLevel(currentLevel, baseXp, exponent)
  const nextLevelXp = xpForLevel(currentLevel + 1, baseXp, exponent)
  const range = nextLevelXp - currentLevelXp
  if (range <= 0) return 1
  return Math.min(1, (currentXp - currentLevelXp) / range)
}
