import { withAdminApi } from "@/server/auth/session";

export function GET() {
  return withAdminApi(null, (admin) => Response.json({ admin }));
}
