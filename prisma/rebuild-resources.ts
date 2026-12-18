// Rebuilds every resource's card text (name, search text, display data, categories) from its
// stored answers. Run after changing how card text is built: npm run db:rebuild-resources
// Answers are the source of truth, so this is safe to run any time.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { buildResourceFields, categoryLinks } from "../src/server/services/resource-display";
import type { Answers, CardMapping, SnapshotField } from "../src/types/survey";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const resources = await prisma.resource.findMany({
    select: {
      id: true,
      sourceResponse: {
        select: {
          answers: true,
          version: { select: { fields: true } },
          survey: { select: { cardMapping: true } },
        },
      },
    },
  });

  for (const { id, sourceResponse: response } of resources) {
    const { name, searchText, displayData } = buildResourceFields(
      response.version.fields as SnapshotField[],
      (response.survey.cardMapping ?? {}) as CardMapping,
      response.answers as Answers,
    );
    await prisma.resource.update({
      where: { id },
      data: {
        name,
        searchText,
        displayData,
        categories: { deleteMany: {}, create: categoryLinks(displayData.categories) },
      },
    });
  }
  console.log(`Rebuilt ${resources.length} resources.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
