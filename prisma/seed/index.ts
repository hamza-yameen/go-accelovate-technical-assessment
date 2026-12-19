// Seed entry. Every write is an upsert keyed on a fixed id or unique column, so running twice is safe.
// Existing rows are never overwritten (update: {}), so admin edits to the seeded survey survive a re-seed.
import "dotenv/config";
import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { buildResourceFields } from "../../src/server/services/resource-display";
import type { Answers } from "../../src/types/survey";
import { SEED_PASSWORD, seedAdmins } from "./data/admins";
import { sampleResponses } from "./data/resources";
import { CATEGORY_NAMES, cardMapping, survey, surveyFields } from "./data/survey";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Catches typos in sample data: every chosen option must exist on its field.
function assertAnswersMatchFields(id: string, answers: Answers) {
  for (const [key, answer] of Object.entries(answers)) {
    const field = surveyFields.find((f) => f.key === key);
    if (!field) throw new Error(`${id}: unknown field "${key}"`);
    if (!field.options.length || answer.value === undefined) continue;
    const values = Array.isArray(answer.value) ? answer.value : [answer.value];
    for (const value of values) {
      if (!field.options.some((o) => o.value === value))
        throw new Error(`${id}: "${value}" is not an option of "${key}"`);
    }
  }
}

// One super admin and three admins, all with the same password (see data/admins.ts).
// Returns the super admin, who is recorded as the reviewer of the approved sample responses.
async function seedAllAdmins() {
  const passwordHash = await hash(SEED_PASSWORD);
  for (const admin of seedAdmins) {
    await prisma.admin.upsert({
      where: { email: admin.email },
      update: {},
      create: { ...admin, passwordHash },
    });
  }
  return prisma.admin.findFirstOrThrow({
    where: { role: "SUPER_ADMIN" },
    orderBy: { createdAt: "asc" },
  });
}

async function seedCategories() {
  const rows = await Promise.all(
    CATEGORY_NAMES.map((name) =>
      prisma.category.upsert({ where: { name }, update: {}, create: { name } }),
    ),
  );
  return new Map(rows.map((c) => [c.name, c.id]));
}

async function seedSurvey() {
  await prisma.survey.upsert({
    where: { id: survey.id },
    update: {},
    create: {
      ...survey,
      isPublished: true,
      cardMapping,
      fields: {
        create: surveyFields.map(({ options, validation, ...field }) => ({
          ...field,
          validation: validation ?? undefined,
          options: { create: options },
        })),
      },
      versions: { create: { version: 1, fields: surveyFields } },
    },
  });
  // Responses are pinned to version 1, the snapshot that matches the sample answers.
  return prisma.surveyVersion.findFirstOrThrow({ where: { surveyId: survey.id, version: 1 } });
}

async function seedResources(adminId: string, versionId: string, categoryIds: Map<string, string>) {
  for (const sample of sampleResponses) {
    assertAnswersMatchFields(sample.id, sample.answers);
    const createdAt = new Date(Date.now() - sample.daysAgo * 86_400_000);
    const approved = sample.status === "APPROVED";

    await prisma.surveyResponse.upsert({
      where: { id: sample.id },
      update: {},
      create: {
        id: sample.id,
        surveyId: survey.id,
        versionId,
        answers: sample.answers,
        status: sample.status,
        createdAt,
        ...(approved && {
          reviewerId: adminId,
          reviewedAt: new Date(createdAt.getTime() + 86_400_000),
        }),
      },
    });
    if (!approved) continue;

    const { name, searchText, displayData } = buildResourceFields(
      surveyFields,
      cardMapping,
      sample.answers,
    );
    await prisma.resource.upsert({
      where: { sourceResponseId: sample.id },
      update: {},
      create: {
        sourceResponseId: sample.id,
        name,
        searchText,
        displayData,
        latitude: sample.latitude,
        longitude: sample.longitude,
        createdAt,
        categories: {
          create: displayData.categories.map((categoryName) => {
            const categoryId = categoryIds.get(categoryName);
            if (!categoryId) throw new Error(`${sample.id}: no category named "${categoryName}"`);
            return { categoryId };
          }),
        },
      },
    });
  }
}

async function main() {
  const admin = await seedAllAdmins();
  const categoryIds = await seedCategories();
  const version = await seedSurvey();
  await seedResources(admin.id, version.id, categoryIds);

  const [admins, surveys, responses, resources] = await Promise.all([
    prisma.admin.count(),
    prisma.survey.count(),
    prisma.surveyResponse.count(),
    prisma.resource.count(),
  ]);
  console.log(
    `Seeded: ${admins} admin(s), ${categoryIds.size} categories, ${surveys} survey(s), ${responses} responses, ${resources} resources.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
