import { deviceStorage } from '@/lib/supabase';

/** Newest completed challenge first by end date, or null when there is none. */
export function findLatestCompleted<T extends { challenges: any }>(participations?: T[] | null): T | null {
  const completed = (participations ?? []).filter((p) => p.challenges?.status === 'completed');
  completed.sort(
    (a, b) => new Date(b.challenges.end_date ?? 0).getTime() - new Date(a.challenges.end_date ?? 0).getTime()
  );
  return completed[0] ?? null;
}

/**
 * Rank by points among players still in the running. Equal scores share a rank,
 * which matches how the payout splits the pot.
 */
export function getSharedRank(points: number, qualified: { points: number }[]): number {
  return 1 + qualified.filter((p) => p.points > points).length;
}

export function getOrdinal(n: number): string {
  const teens = n % 100;
  if (teens >= 11 && teens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

// Only the latest result is remembered, so older challenges never pop up in turn.
const seenKey = (userId: string) => `results-seen-${userId}`;

export async function getSeenResult(userId: string): Promise<string | null> {
  try {
    return await deviceStorage.getItem(seenKey(userId));
  } catch {
    return null;
  }
}

export async function markResultSeen(userId: string, challengeId: string): Promise<void> {
  try {
    await deviceStorage.setItem(seenKey(userId), challengeId);
  } catch (error) {
    console.error('Error saving seen result:', error);
  }
}
