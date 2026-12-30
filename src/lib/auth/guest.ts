import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/server/db";
import { hashToken } from "./session";

// A guest is a browser that posted a score without an account. It has its own cookie and
// table, separate from sessions, so a guest can never pass for a signed-in player.
const COOKIE = "guest";
const DAYS = 365;

export type Guest = { id: number; name: string };

const expiry = () => new Date(Date.now() + DAYS * 86400_000);

async function setCookie(token: string, expires: Date) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // page scripts can't read it
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

/** Makes this browser a new guest with this name. */
export async function startGuest(name: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = expiry();
  await db()`insert into guests (name, token_hash, expires_at) values (${name}, ${hashToken(token)}, ${expires.toISOString()})`;
  await setCookie(token, expires);
}

export async function currentGuest(): Promise<Guest | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const rows = (await db()`
    select id, name from guests where token_hash = ${hashToken(token)} and expires_at > now()
  `) as { id: number; name: string }[];
  return rows[0] ? { id: Number(rows[0].id), name: rows[0].name } : null;
}

/** Keeps an active guest's cookie from running out. */
export async function renewGuest() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return;
  const expires = expiry();
  await db()`update guests set expires_at = ${expires.toISOString()} where token_hash = ${hashToken(token)}`;
  await setCookie(token, expires);
}

/** This browser stops being the guest. Their scores stay on the board. */
export async function endGuest() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db()`update guests set expires_at = now() where token_hash = ${hashToken(token)}`;
  jar.delete(COOKIE);
}

/**
 * Moves this browser's guest scores to the player, and reports whether there was a guest.
 * The cookie is the proof they're theirs; a matching name alone proves nothing.
 */
export async function claimGuest(playerId: number) {
  const guest = await currentGuest();
  if (!guest) return false;
  const sql = db();
  await sql.transaction([
    sql`update scores set player_id = ${playerId}, guest_id = null where guest_id = ${guest.id}`,
    sql`delete from guests where id = ${guest.id}`,
  ]);
  (await cookies()).delete(COOKIE);
  return true;
}
