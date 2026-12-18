import { appUrl, renderEmail } from "./layout";

export function newResponseEmail(data: { surveyTitle: string; title: string; responseId: string }) {
  return renderEmail({
    subject: `New response: ${data.title}`,
    heading: "A new survey response is waiting for review",
    paragraphs: [`"${data.title}" was submitted to the survey "${data.surveyTitle}".`],
    button: { label: "Review response", url: appUrl(`/admin/survey/responses/${data.responseId}`) },
  });
}
