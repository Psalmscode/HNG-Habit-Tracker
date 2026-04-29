export function calculateCurrentStreak(completions: string[], today?: string): number {
  const todayStr = today ?? new Date().toISOString().split('T')[0];

  // Remove duplicates
  const unique = Array.from(new Set(completions));

  // Sort ascending
  unique.sort();

  if (!unique.includes(todayStr)) {
    return 0;
  }

  // Count consecutive days backwards from today
  let streak = 0;
  let current = new Date(todayStr + 'T00:00:00Z');

  while (true) {
    const dateStr = current.toISOString().split('T')[0];
    if (unique.includes(dateStr)) {
      streak++;
      current = new Date(current.getTime() - 86400000);
    } else {
      break;
    }
  }

  return streak;
}
