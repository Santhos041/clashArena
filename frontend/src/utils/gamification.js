export function getLevel(count) {
  return Math.floor(count / 10) + 1;
}

export function getDSATitle(count) {
  const lvl = getLevel(count);
  if (lvl <= 2) return "Array Amateur";
  if (lvl <= 5) return "Recursion Ranger";
  return "Graph Grandmaster";
}

export function getSQLTitle(count) {
  const lvl = getLevel(count);
  if (lvl <= 2) return "Join Novice";
  if (lvl <= 5) return "Index Master";
  return "Query God";
}

export function getMultiplierLabel(streak) {
  if (streak >= 7) return "1.5x";
  if (streak >= 3) return "1.2x";
  return "1.0x";
}

export function getStreakEmoji(streak) {
  if (streak >= 7) return "🔥🔥🔥";
  if (streak >= 3) return "🔥🔥";
  if (streak >= 1) return "🔥";
  return "💤";
}

export function getLevelProgress(count) {
  return (count % 10) * 10; // 0–100%
}

export function isUnderdog(user, other) {
  const gap = (other?.total_points || 0) - (user?.total_points || 0);
  return gap > 20;
}