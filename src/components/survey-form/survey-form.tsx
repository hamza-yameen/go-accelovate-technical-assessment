"use client";

import { CircleCheckIcon } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { submitResponse } from "@/server/surveys/submit";
import type { Answer, Answers, FormField } from "@/types/survey";
import { answerError, answersSchema, fieldErrors, imageError } from "@/validators/answers";
import { FieldInput } from "./field-input";

export type { FormField };

// Renders a survey from its field definitions. Without a surveyId it is the builder's preview:
// it checks the answers but never sends them.
export function SurveyForm({
  surveyId,
  title,
  intro,
  termsText,
  closingMessage,
  fields,
  idPrefix = "field",
  titleAs = "h1",
}: {
  surveyId?: string;
  title: string;
  intro: string | null;
  termsText: string | null;
  closingMessage?: string | null;
  fields: FormField[];
  idPrefix?: string;
  titleAs?: "h1" | "h2";
}) {
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [image, setImage] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Fields checked at least once. From then on they are re-checked on every change.
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<{ error?: string; ok?: string }>({});
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const Title = titleAs;
  const imageField = fields.find((f) => f.type === "IMAGE");

  // The same rules the server runs, for one field.
  const errorFor = (field: FormField, answer: Answer | undefined, file = image) =>
    (field.type === "IMAGE" ? imageError(field, file) : answerError(field, answer)) ?? "";

  const setAnswer = (field: FormField, answer: Answer | undefined) => {
    setAnswers((prev) => ({ ...prev, [field.key]: answer }));
    if (touched[field.key])
      setErrors((prev) => ({ ...prev, [field.key]: errorFor(field, answer) }));
  };

  const checkField = (field: FormField) => {
    setTouched((prev) => ({ ...prev, [field.key]: true }));
    setErrors((prev) => ({ ...prev, [field.key]: errorFor(field, answers[field.key]) }));
  };

  const showErrors = (next: Record<string, string>, message: string) => {
    setErrors(next);
    setTouched(Object.fromEntries(fields.map((f) => [f.key, true])));
    setNotice({ error: message });
    const first = fields.find((f) => next[f.key]);
    if (first) document.getElementById(`${idPrefix}-${first.key}-block`)?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Same checks the server runs, so most mistakes are caught without a round trip.
    const result = answersSchema(fields).safeParse(answers);
    const next = result.success ? {} : fieldErrors(result.error);
    const fileError = imageField && imageError(imageField, image);
    if (imageField && fileError) next[imageField.key] = fileError;
    if (Object.keys(next).length > 0)
      return showErrors(next, "Please fix the answers marked below.");

    if (!surveyId) return setNotice({ ok: "Preview: all answers are valid. Nothing was sent." });

    const data = new FormData();
    data.set("answers", JSON.stringify(answers));
    if (image) data.set("image", image);
    data.set("homepage", String(new FormData(event.currentTarget).get("homepage") ?? ""));

    startTransition(async () => {
      try {
        const response = await submitResponse(surveyId, data);
        if (response.ok) {
          setDone(true);
          window.scrollTo({ top: 0 });
        } else {
          showErrors(response.fieldErrors ?? {}, response.error ?? "Something went wrong.");
        }
      } catch {
        setNotice({ error: "We couldn't send your answers. Check your connection and try again." });
      }
    });
  };

  if (done) {
    return (
      <div
        role="status"
        tabIndex={-1}
        ref={(el) => el?.focus()}
        className="space-y-3 rounded-xl border p-6 text-center outline-none sm:p-10"
      >
        <CircleCheckIcon className="mx-auto size-10 text-primary" aria-hidden />
        <Title className="text-2xl font-semibold tracking-tight">Thank you!</Title>
        <p className="whitespace-pre-line text-muted-foreground">
          {closingMessage || "Your response has been submitted."}
        </p>
      </div>
    );
  }

  return (
    <form className="space-y-6" noValidate onSubmit={submit}>
      <div className="space-y-3">
        <Title className="text-2xl font-semibold tracking-tight text-balance">{title}</Title>
        {intro && <p className="text-sm whitespace-pre-line text-muted-foreground">{intro}</p>}
        <p className="text-xs text-muted-foreground">
          Fields marked <span className="text-destructive">*</span> are required.
        </p>
      </div>

      {/* Honeypot: hidden from people and screen readers. Bots that fill it in are ignored. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input name="homepage" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {fields.map((field) => (
        <FieldInput
          key={field.key}
          field={field}
          id={`${idPrefix}-${field.key}`}
          termsText={termsText}
          answer={answers[field.key]}
          onChange={(answer) => setAnswer(field, answer)}
          onFile={(file) => {
            setImage(file);
            setTouched((prev) => ({ ...prev, [field.key]: true }));
            setErrors((prev) => ({ ...prev, [field.key]: errorFor(field, undefined, file) }));
          }}
          onBlur={() => checkField(field)}
          error={errors[field.key]}
        />
      ))}

      <div aria-live="polite">
        {notice.error && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {notice.error}
          </p>
        )}
        {notice.ok && <p className="rounded-lg bg-muted p-3 text-sm">{notice.ok}</p>}
      </div>

      <Button type="submit" disabled={pending} className="h-11 w-full sm:w-auto">
        {pending ? "Sending…" : "Submit"}
      </Button>
    </form>
  );
}
