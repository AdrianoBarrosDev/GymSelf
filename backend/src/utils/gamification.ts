export type RankName =
  | 'Ferro'
  | 'Bronze'
  | 'Prata'
  | 'Ouro'
  | 'Platina'
  | 'Diamante'
  | 'Mestre';

export interface XpConfig {
  set_xp: number;
  exercise_xp: number;
  workout_xp: number;
  pr_xp: number;
  weekly_goal_xp: number;
}

export const DEFAULT_XP_CONFIG: XpConfig = {
  set_xp: 5,
  exercise_xp: 10,
  workout_xp: 20,
  pr_xp: 30,
  weekly_goal_xp: 50,
};

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;

  let xp = 0;
  for (let l = 2; l <= level; l++) {
    if (l <= 5) {
      xp += 100 + (l - 2) * 50; // 100, 150, 200, 250 -> L5 = 700
    } else if (l <= 10) {
      xp += 300 + (l - 6) * 30; // 300..420 -> L10 = 2500
    } else if (l <= 20) {
      xp += 460 + (l - 11) * 20; // 460..640 -> L20 = 8000
    } else if (l <= 30) {
      xp += 820 + (l - 21) * 40; // 820..1180 -> L30 = 18000
    } else if (l <= 50) {
      xp += 1220 + (l - 31) * 40; // 1220..1980 -> L50 = 50000
    } else {
      xp += 2200 + (l - 51) * 50;
    }
  }
  return xp;
}

export function calculateLevelFromXp(totalXp: number): number {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xpRequiredForLevel(level + 1) <= safeXp) {
    level++;
    if (level >= 200) break;
  }
  return level;
}

export function calculateRankFromLevel(level: number): RankName {
  if (level <= 5) return 'Ferro';
  if (level <= 10) return 'Bronze';
  if (level <= 20) return 'Prata';
  if (level <= 30) return 'Ouro';
  if (level <= 40) return 'Platina';
  if (level <= 50) return 'Diamante';
  return 'Mestre';
}

export function getLevelProgress(totalXp: number) {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = calculateLevelFromXp(safeXp);
  const rank = calculateRankFromLevel(level);
  const currentLevelXp = xpRequiredForLevel(level);
  const nextLevelXp = xpRequiredForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const progressXp = safeXp - currentLevelXp;
  const percentage = Math.min(100, Math.max(0, Math.round((progressXp / span) * 100)));

  return {
    total_xp: safeXp,
    current_level: level,
    current_rank: rank,
    current_level_xp: currentLevelXp,
    next_level_xp: nextLevelXp,
    xp_in_level: progressXp,
    xp_needed_for_next: span,
    progress_percentage: percentage,
  };
}
