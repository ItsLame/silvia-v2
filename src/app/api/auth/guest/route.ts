import { db } from "@/lib/server/db";
import { clientIp, fail, json, readJson, sameOrigin } from "@/lib/server/http";
import { endGuest, startGuest } from "@/lib/auth/guest";
import { nameProblem, normalizeName } from "@/lib/auth/names";
import { allow } from "@/lib/server/rate-limit";

// Pick a name to post scores under without an account. Guests can share a name with each
// other, and don't reserve it: an account can still be made with it later.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Bad origin.", 403);
  const body = await readJson(request);
  const name = normalizeName(String(body?.name ?? ""));
  const problem = nameProblem(name);
  if (problem) return fail(problem, 400);
  if (!(await allow(`guest:ip:${await clientIp()}`, 10, 3600))) {
    return fail("Too many new names from here. Try again in an hour.", 429);
  }
  const taken = (await db()`select 1 from players where name = ${name}`) as unknown[];
  if (taken.length) return fail("That name has an account. Sign in, or pick another.", 409);

  await startGuest(name);
  return json({ guest: { name } }, 201);
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return fail("Bad origin.", 403);
  await endGuest();
  return json({ guest: null });
}
