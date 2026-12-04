// Admin order secret — demo-grade, same gate as /admin (lib/admin.ts):
// the admin password, unless SEED_SECRET is set in Netlify, which wins.
// Checked server-side only; never returned or logged.
import { ADMIN_PASSWORD } from "@/lib/admin";

export function adminSecretOk(req: Request): boolean {
  const expected = process.env.SEED_SECRET || ADMIN_PASSWORD;
  const url = new URL(req.url);
  const fromQuery = url.searchParams.get("secret");
  const fromHeader = req.headers.get("x-admin-secret");
  return fromQuery === expected || fromHeader === expected;
}
