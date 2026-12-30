import { json } from "@/lib/server/http";
import { currentGuest } from "@/lib/auth/guest";
import { currentPlayer } from "@/lib/auth/session";

export async function GET() {
  const [player, guest] = await Promise.all([currentPlayer(), currentGuest()]);
  return json({ player: player ? { name: player.name } : null, guest: guest ? { name: guest.name } : null });
}
