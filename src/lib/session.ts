import { cookies } from "next/headers";

export const SESSION_COOKIE = "gs_sid";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 400; // ~13 months

/** Guest session id. Middleware guarantees the cookie exists on every page/API request. */
export async function getSessionId(): Promise<string> {
  const jar = await cookies();
  const sid = jar.get(SESSION_COOKIE)?.value;
  if (!sid) throw new Error("Session cookie missing");
  return sid;
}
