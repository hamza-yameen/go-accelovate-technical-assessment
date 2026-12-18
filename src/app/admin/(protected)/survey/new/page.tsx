import { Suspense } from "react";
import { LoadingState } from "@/components/common/loading-state";
import { SurveyEditor } from "@/components/survey-builder/survey-editor";
import { requireAdmin } from "@/server/auth/session";

export const metadata = { title: "New survey · Admin" };

export default function NewSurveyPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <NewSurvey />
    </Suspense>
  );
}

// Starts empty and stores nothing; the survey is created on the first Save.
async function NewSurvey() {
  await requireAdmin("manageSurveys");
  return (
    <SurveyEditor
      id={null}
      initialDraft={{ title: "", intro: "", closingMessage: "", termsText: "", fields: [] }}
      isPublished={false}
      version={null}
    />
  );
}
