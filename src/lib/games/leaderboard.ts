import { db } from "@/lib/server/db";

export type Period = "week" | "all";

/** Monday 00:00 UTC of the current week. */
export function weekStart(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const daysSinceMonday = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - daysSinceMonday);
  return d;
}

const since = (period: Period) => (period === "week" ? weekStart() : new Date(0)).toISOString();

/** Whose score it is: an account's, or a guest's. */
export type Owner = { kind: "player" | "guest"; id: number };

/** Names can repeat (a guest's may match an account's), so rows are told apart by `id`. */
export type Entry = {
  id: string;
  rank: number;
  name: string;
  guest: boolean;
  you: boolean;
  score: number;
  level: number;
  wpm: number;
  at: string;
};

/** Each player's and guest's best score in the period, highest first (earlier scores win ties). */
export async function topScores(game: string, period: Period, viewer: Owner | null, limit = 20): Promise<Entry[]> {
  const rows = (await db()`
    with best as (
      select distinct on (player_id, guest_id) id, player_id, guest_id, score, level, wpm, created_at
      from scores
      where game = ${game} and not hidden and created_at >= ${since(period)}
      order by player_id, guest_id, score desc, created_at asc
    )
    select b.id, b.player_id, b.guest_id, coalesce(p.name, g.name) as name, b.score, b.level, b.wpm, b.created_at
    from best b
    left join players p on p.id = b.player_id
    left join guests g on g.id = b.guest_id
    order by b.score desc, b.created_at asc
    limit ${limit}
  `) as {
    id: string;
    player_id: string | null;
    guest_id: string | null;
    name: string;
    score: number;
    level: number;
    wpm: number;
    created_at: string;
  }[];
  return rows.map((r, i) => {
    const guest = r.guest_id !== null;
    return {
      id: String(r.id),
      rank: i + 1,
      name: r.name,
      guest,
      you: !!viewer && (viewer.kind === "guest") === guest && Number(r.guest_id ?? r.player_id) === viewer.id,
      score: r.score,
      level: r.level,
      wpm: r.wpm,
      at: r.created_at,
    };
  });
}

/** A player's or guest's best in the period and its rank, or null if they have no score in it. */
export async function standing(game: string, period: Period, owner: Owner) {
  const playerId = owner.kind === "player" ? owner.id : null;
  const guestId = owner.kind === "guest" ? owner.id : null;
  const rows = (await db()`
    with best as (
      select distinct on (player_id, guest_id) player_id, guest_id, score, created_at
      from scores
      where game = ${game} and not hidden and created_at >= ${since(period)}
      order by player_id, guest_id, score desc, created_at asc
    ),
    me as (select score, created_at from best where player_id = ${playerId}::bigint or guest_id = ${guestId}::bigint)
    select me.score,
      (select count(*)::int from best b
        where b.score > me.score or (b.score = me.score and b.created_at < me.created_at)) + 1 as rank
    from me
  `) as { score: number; rank: number }[];
  return rows[0] ?? null;
}
