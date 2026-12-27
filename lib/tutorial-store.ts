import { query } from "./db";

export type TutorialStatus = {
  seen: boolean;
  tutorialSeenAt: Date | null;
};

function toStatus(tutorialSeenAt: Date | null | undefined): TutorialStatus {
  const seenAt = tutorialSeenAt ?? null;
  return {
    seen: seenAt != null,
    tutorialSeenAt: seenAt,
  };
}

export function serializeTutorialStatus(status: TutorialStatus) {
  return {
    seen: status.seen,
    tutorialSeenAt: status.tutorialSeenAt
      ? status.tutorialSeenAt.toISOString()
      : null,
  };
}

export async function getTutorialStatus(
  userId: string,
): Promise<TutorialStatus> {
  const result = await query<{ tutorial_seen_at: Date | null }>(
    `SELECT tutorial_seen_at
     FROM user_profiles
     WHERE user_id = $1`,
    [userId],
  );
  return toStatus(result.rows[0]?.tutorial_seen_at);
}

export async function markTutorialSeen(
  userId: string,
): Promise<TutorialStatus | null> {
  const result = await query<{ tutorial_seen_at: Date }>(
    `UPDATE user_profiles
     SET tutorial_seen_at = NOW()
     WHERE user_id = $1
     RETURNING tutorial_seen_at`,
    [userId],
  );
  const seenAt = result.rows[0]?.tutorial_seen_at;
  if (!seenAt) {
    return null;
  }
  return toStatus(seenAt);
}
