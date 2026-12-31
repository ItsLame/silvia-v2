import { json } from "@/lib/server/http";
import { type Owner, type Period, standing, topScores } from "@/lib/games/leaderboard";
import { currentGuest } from "@/lib/auth/guest";
import { currentPlayer } from "@/lib/auth/session";

export async function GET(request: Request) {
  const period: Period = new URL(request.url).searchParams.get("period") === "all" ? "all" : "week";
  // An account comes before a guest name from the same browser.
  const player = await currentPlayer();
  const guest = player ? null : await currentGuest();
  const viewer: Owner | null = player
    ? { kind: "player", id: player.id }
    : guest
      ? { kind: "guest", id: guest.id }
      : null;
  const [entries, yours] = await Promise.all([
    topScores("wordfall", period, viewer),
    viewer && standing("wordfall", period, viewer),
  ]);
  const name = (player ?? guest)?.name;
  return json({ period, entries, you: viewer ? { name, guest: !!guest, standing: yours } : null });
}
