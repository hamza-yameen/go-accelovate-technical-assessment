import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/loading-state";
import { SurveyForm } from "@/components/survey-form/survey-form";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import { updateResource } from "@/server/resources/actions";
import type { Answers, FormField } from "@/types/survey";

export const metadata = { title: "Edit resource · Admin" };

export default function EditResourcePage({ params }: PageProps<"/admin/resources/[id]">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <EditResource params={params} />
    </Suspense>
  );
}

async function EditResource({ params }: Pick<PageProps<"/admin/resources/[id]">, "params">) {
  await requireAdmin("manageResources");
  const { id } = await params;

  const resource = await prisma.resource.findUnique({
    where: { id },
    include: {
      sourceResponse: {
        select: {
          id: true,
          answers: true,
          imagePath: true,
          version: { select: { fields: true } },
          survey: { select: { termsText: true } },
        },
      },
    },
  });
  if (!resource) notFound();

  const response = resource.sourceResponse;
  const fields = response.version.fields as FormField[];
  const imageKeys = new Set(fields.filter((f) => f.type === "IMAGE").map((f) => f.key));
  const answers = Object.fromEntries(
    Object.entries(response.answers as Answers).filter(([key]) => !imageKeys.has(key)),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <Link
          href="/admin/resources"
          className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:underline md:min-h-0"
        >
          <ArrowLeftIcon className="size-4" aria-hidden /> All resources
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Edit {resource.name}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {resource.isActive ? <Badge>Active</Badge> : <Badge variant="outline">Inactive</Badge>}
          <Link
            href={`/admin/survey/responses/${response.id}`}
            className="underline underline-offset-4"
          >
            Original response
          </Link>
        </div>
      </div>

      <SurveyForm
        title="Details"
        titleAs="h2"
        intro="Changes update the original response, then the card on the home page is rebuilt from it. If the address changes, the location is looked up again."
        termsText={response.survey.termsText}
        fields={fields}
        idPrefix="edit"
        initialAnswers={answers}
        currentImage={response.imagePath}
        onSave={updateResource.bind(null, resource.id)}
      />
    </div>
  );
}
