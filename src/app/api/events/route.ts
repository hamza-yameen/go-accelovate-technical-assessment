import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/server/db/prisma-client";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import { CATEGORY_EVENT } from "@/validators/dashboard";

const bodySchema = z.object({ category: z.string().trim().min(1).max(200) });

export async function POST(request: Request) {
  if (!rateLimit(`events:${clientIp(await headers())}`, 60, 60_000)) {
    return new Response(null, { status: 429 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  const category = await prisma.category.findUnique({
    where: { name: parsed.data.category },
    select: { name: true },
  });
  if (!category) return new Response(null, { status: 400 });

  await prisma.analyticsEvent.create({ data: { name: CATEGORY_EVENT, category: category.name } });
  return new Response(null, { status: 204 });
}
