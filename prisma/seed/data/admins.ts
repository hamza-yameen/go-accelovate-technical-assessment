import type { AdminRole } from "../../../src/generated/prisma/client";

export const SEED_PASSWORD = "Admin@12345";

export const seedAdmins: { email: string; name: string; role: AdminRole }[] = [
  { email: "superadmin@example.com", name: "Super Admin", role: "SUPER_ADMIN" },
  { email: "sarah.admin@example.com", name: "Sarah Mitchell", role: "ADMIN" },
  { email: "david.admin@example.com", name: "David Chen", role: "ADMIN" },
  { email: "maria.admin@example.com", name: "Maria Lopez", role: "ADMIN" },
];
