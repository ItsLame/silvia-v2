import { db } from "@/lib/server/db";
import { clientIp, fail, json, readJson, sameOrigin } from "@/lib/server/http";
import { type Owner, standing } from "@/lib/games/leaderboard";
import { allow } from "@/lib/server/rate-limit";
import { currentGuest, renewGuest } from "@/lib/auth/guest";
import { currentPlayer } from "@/lib/auth/session";
import { implausible, parseSubmission } from "@/lib/games/wordfall-checks";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Bad origin.", 403);
  const body = await readJson(request);
  const player = await currentPlayer();
  // Only when asked to: someone whose session ran out should sign in again, not have
  // their score quietly posted as a guest's.
  const guest = !player && body?.asGuest === true ? await currentGuest() : null;
  let owner: Owner;
  if (player) {
    owner = { kind: "player", id: player.id };
    if (!(await allow(`score:player:${player.id}`, 60, 3600))) return fail("Slow down.", 429);
  } else if (guest) {
    owner = { kind: "guest", id: guest.id };
    // By address, since a new guest name is free.
    if (!(await allow(`score:guest-ip:${await clientIp()}`, 10, 3600))) {
      return fail("Too many guest scores from here. Sign up to post this one, or try again later.", 429);
    }
  } else return fail("Sign in to post a score.", 401);

  const runId = typeof body?.runId === "string" ? body.runId : "";
  const s = parseSubmission(body);
  if (!s || !/^[0-9a-f-]{36}$/.test(runId)) return fail("That score didn't look right.", 400);

  const sql = db();
  // Use up the ticket atomically: each run can post one score, within 3 hours.
  const runs = (await sql`
    update runs set used_at = now()
    where id = ${runId} and game = 'wordfall' and used_at is null and started_at > now() - interval '3 hours'
    returning extract(epoch from (now() - started_at))::float as elapsed
  `) as { elapsed: number }[];
  if (!runs[0]) return fail("That game can't be posted (already posted or too old).", 409);

  const why = implausible(s, runs[0].elapsed);
  if (why) return fail("That score didn't add up, so it wasn't posted.", 422);

  await sql`
    insert into scores (run_id, player_id, guest_id, game, score, level, words, wpm, accuracy, duration_ms)
    values (${runId}, ${player?.id ?? null}, ${guest?.id ?? null}, 'wordfall', ${s.score}, ${s.level}, ${s.words}, ${s.wpm}, ${s.accuracy}, ${s.durationMs})
  `;
  if (guest) await renewGuest();
  const [week, all] = await Promise.all([
    standing("wordfall", "week", owner),
    standing("wordfall", "all", owner),
  ]);
  return json({ posted: true, week, all }, 201);
}
