"use client";

import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SurveyForm, type FormField } from "@/components/survey-form/survey-form";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { DISPLAY_ROLES, FIELD_TYPES } from "@/config/field-types";
import { FieldType } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import { publishSurvey, saveSurvey, unpublishSurvey } from "@/server/surveys/actions";
import type { DisplayRole, FieldRules } from "@/types/survey";
import { FieldEditor, IconButton } from "./field-editor";

export type EditorOption = { label: string; value: string; saved: boolean };

export type EditorField = {
  uid: string; // React key; the field key can still change until the first save
  saved: boolean; // saved fields keep their key, because answers are stored by it
  key: string;
  label: string;
  helperText: string;
  placeholder: string;
  type: FieldType;
  required: boolean;
  allowOther: boolean;
  allowNa: boolean;
  validation: FieldRules;
  options: EditorOption[];
  displayRole: DisplayRole | null;
};

export type Draft = {
  title: string;
  intro: string;
  closingMessage: string;
  termsText: string;
  fields: EditorField[];
};

const BUTTON = "min-h-11 md:min-h-8";

// "Opening Hours!" -> "openingHours"
function keyFromLabel(label: string) {
  const words = label.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const key = words
    .slice(0, 4)
    .map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1)))
    .join("");
  return /^[a-z]/.test(key) ? key : `field${key}`;
}

function unique(base: string, taken: string[]) {
  let value = base;
  for (let n = 2; taken.includes(value); n++) value = `${base}${n}`;
  return value;
}

function toFormField(f: EditorField): FormField {
  return {
    ...f,
    helperText: f.helperText || null,
    placeholder: f.placeholder || null,
  };
}

export function SurveyEditor({
  id,
  initialDraft,
  isPublished,
  version,
  hasUnpublishedChanges = false,
}: {
  id: string | null; // null = a new survey that isn't saved yet
  initialDraft: Draft;
  isPublished: boolean;
  version: number | null;
  hasUnpublishedChanges?: boolean; // saved fields differ from the live version
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [dirty, setDirty] = useState(false);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [openUid, setOpenUid] = useState<string | null>(null);
  const [newType, setNewType] = useState<FieldType>(FieldType.SHORT_TEXT);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  // While there are unsaved changes, stop the admin from leaving by accident.
  useEffect(() => {
    if (!dirty) return;

    // Closing or reloading the tab: browsers only allow their own generic prompt here.
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();

    // Any link inside the app (sidebar, back link...): ask with our own dialog instead.
    // Runs in the capture phase, so it sees the click before Next's <Link> navigates.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaveTo(url.pathname + url.search);
    };

    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const change = (next: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...next }));
    setDirty(true);
    setMessage({});
  };
  const fields = draft.fields;

  const updateField = (uid: string, patch: Partial<EditorField>) => {
    change({
      fields: fields.map((f) => {
        if (f.uid !== uid) return f;
        const next = { ...f, ...patch };
        if (!f.saved && patch.label !== undefined) {
          const otherKeys = fields.filter((o) => o.uid !== uid).map((o) => o.key);
          next.key = unique(keyFromLabel(patch.label), otherKeys);
        }
        return next;
      }),
    });
  };

  const moveField = (index: number, by: -1 | 1) => {
    const next = [...fields];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    change({ fields: next });
  };

  const addField = () => {
    const field: EditorField = {
      uid: crypto.randomUUID(),
      saved: false,
      key: unique(
        "field",
        fields.map((f) => f.key),
      ),
      label: "",
      helperText: "",
      placeholder: "",
      type: newType,
      required: newType === "TERMS",
      allowOther: false,
      allowNa: false,
      validation: {},
      options: FIELD_TYPES[newType].hasOptions
        ? [{ label: "Option 1", value: "option-1", saved: false }]
        : [],
      displayRole: null,
    };
    change({ fields: [...fields, field] });
    setOpenUid(field.uid);
  };

  // Sends only what the server needs; it validates everything again.
  const toInput = () => ({
    ...draft,
    fields: fields.map((f) => ({
      key: f.key,
      label: f.label,
      helperText: f.helperText,
      placeholder: f.placeholder,
      type: f.type,
      required: f.required,
      allowOther: f.allowOther,
      allowNa: f.allowNa,
      validation: f.validation,
      displayRole: f.displayRole,
      options: f.options.map((o) => ({ label: o.label, value: o.value })),
    })),
  });

  const markSaved = () => {
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f) => ({
        ...f,
        saved: true,
        options: f.options.map((o) => ({ ...o, saved: true })),
      })),
    }));
    setDirty(false);
  };

  // Nothing reaches the database until the admin presses a button.
  // Returns the survey id, or null if saving failed (the error is already shown).
  const saveDraft = async () => {
    if (id && !dirty) return id;
    const saved = await saveSurvey(id, toInput());
    if (saved.error || !saved.id) {
      setMessage({ error: saved.error });
      return null;
    }
    markSaved();
    return saved.id;
  };

  // A new survey gets its id on the first save, so move to its own edit page.
  const openSaved = (surveyId: string) => {
    if (!id) router.replace(`/admin/survey/${surveyId}`);
  };

  const onSave = () =>
    startTransition(async () => {
      const surveyId = await saveDraft();
      if (!surveyId) return;
      setMessage({
        ok: isPublished
          ? `Draft saved. The public form still shows version ${version} until you publish.`
          : "Draft saved.",
      });
      openSaved(surveyId);
    });

  const onPublish = () =>
    startTransition(async () => {
      const surveyId = await saveDraft();
      if (!surveyId) return;
      const published = await publishSurvey(surveyId);
      setMessage(
        published.error
          ? { error: published.error }
          : { ok: `Published version ${published.version}. The public form now shows it.` },
      );
      openSaved(surveyId);
    });

  const onUnpublish = () =>
    startTransition(async () => {
      if (!id) return;
      const result = await unpublishSurvey(id);
      setMessage(
        result.error
          ? { error: result.error }
          : { ok: "Unpublished. The public link now says the survey isn't available." },
      );
    });

  const onSaveAndLeave = () =>
    startTransition(async () => {
      const surveyId = await saveDraft();
      const target = leaveTo;
      setLeaveTo(null);
      if (surveyId && target) router.push(target);
    });

  const onDiscardAndLeave = () => {
    const target = leaveTo;
    setDirty(false);
    setLeaveTo(null);
    if (target) router.push(target);
  };

  const roleTakenBy = (role: DisplayRole, uid: string) =>
    fields.find((f) => f.uid !== uid && f.displayRole === role)?.label || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <Link
            href="/admin/survey"
            className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:underline md:min-h-0"
          >
            <ArrowLeftIcon className="size-4" aria-hidden /> All surveys
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-balance">
            {id ? "Edit survey" : "New survey"}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {isPublished ? (
              <Badge>Live: version {version}</Badge>
            ) : (
              <Badge variant="outline">{id ? "Draft, not published" : "New"}</Badge>
            )}
            <span
              className={cn(
                dirty || hasUnpublishedChanges
                  ? "font-medium text-amber-700 dark:text-amber-400"
                  : "text-muted-foreground",
              )}
            >
              {dirty
                ? "Unsaved changes"
                : !id
                  ? "Not saved yet"
                  : hasUnpublishedChanges
                    ? "Saved changes not published yet"
                    : "All changes saved"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {id && isPublished && (
            <Link
              href={`/survey/${id}`}
              target="_blank"
              className={buttonVariants({ variant: "ghost", className: "min-h-11 md:min-h-8" })}
            >
              Open public form
            </Link>
          )}

          {/* Published and nothing new: the only thing to do is take it offline. */}
          {id && isPublished && !dirty && (
            <Button variant="outline" className={BUTTON} disabled={pending} onClick={onUnpublish}>
              Unpublish
            </Button>
          )}

          {(dirty || !id) && (
            <Button
              variant="outline"
              className={BUTTON}
              disabled={pending || !dirty}
              onClick={onSave}
            >
              Save draft
            </Button>
          )}

          {(dirty || !id || !isPublished || hasUnpublishedChanges) && (
            <Button className={BUTTON} disabled={pending || (!id && !dirty)} onClick={onPublish}>
              {pending
                ? "Working…"
                : dirty || !id
                  ? "Save and publish"
                  : isPublished
                    ? "Publish changes"
                    : "Publish"}
            </Button>
          )}
        </div>
      </div>

      <AlertDialog open={leaveTo !== null} onOpenChange={(open) => !open && setLeaveTo(null)}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Save your changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes on this survey. Save them as a draft before you leave, or
              discard them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {/* Short labels so all three buttons fit on one row; on phones they stack. */}
          <AlertDialogFooter>
            <AlertDialogCancel className={BUTTON} disabled={pending}>
              Stay
            </AlertDialogCancel>
            <Button
              variant="destructive"
              className={BUTTON}
              disabled={pending}
              onClick={onDiscardAndLeave}
            >
              Discard changes
            </Button>
            <Button className={BUTTON} disabled={pending} onClick={onSaveAndLeave}>
              {pending ? "Saving…" : "Save and leave"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div aria-live="polite">
        {message.error && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {message.error}
          </p>
        )}
        {message.ok && <p className="rounded-lg bg-muted p-3 text-sm">{message.ok}</p>}
      </div>

      {/* Small screens show one panel at a time. */}
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 lg:hidden">
        {(["edit", "preview"] as const).map((v) => (
          <Button
            key={v}
            variant={view === v ? "secondary" : "ghost"}
            className={cn("min-h-11", view === v && "bg-background")}
            aria-pressed={view === v}
            onClick={() => setView(v)}
          >
            {v === "edit" ? "Editor" : "Preview"}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={cn("min-w-0 space-y-6", view === "preview" && "hidden lg:block")}>
          <section className="space-y-4 rounded-xl border p-4">
            <h2 className="font-semibold">Survey details</h2>
            <TextField label="Title" value={draft.title} onChange={(title) => change({ title })} />
            <TextField
              label="Intro"
              multiline
              value={draft.intro}
              onChange={(intro) => change({ intro })}
              hint="Shown above the form. Leave a blank line between paragraphs."
            />
            <TextField
              label="Closing message"
              multiline
              value={draft.closingMessage}
              onChange={(closingMessage) => change({ closingMessage })}
              hint="Shown after someone submits."
            />
            <TextField
              label="Terms text"
              multiline
              value={draft.termsText}
              onChange={(termsText) => change({ termsText })}
              hint="Shown by the terms acknowledgement field."
            />
            <p className="text-xs text-muted-foreground">
              These texts go live when you save. Field changes go live when you publish.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold">Fields</h2>
            {fields.length === 0 && (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                No fields yet. Add the first one below.
              </p>
            )}
            <ol className="space-y-2">
              {fields.map((field, index) => {
                const open = openUid === field.uid;
                const role = DISPLAY_ROLES.find((r) => r.value === field.displayRole);
                return (
                  <li key={field.uid} className="rounded-xl border">
                    <div className="flex items-start gap-1 p-2">
                      <div className="flex flex-col">
                        <IconButton
                          label="Move up"
                          disabled={index === 0}
                          onClick={() => moveField(index, -1)}
                        >
                          <ArrowUpIcon />
                        </IconButton>
                        <IconButton
                          label="Move down"
                          disabled={index === fields.length - 1}
                          onClick={() => moveField(index, 1)}
                        >
                          <ArrowDownIcon />
                        </IconButton>
                      </div>
                      <button
                        type="button"
                        className="min-h-11 min-w-0 flex-1 rounded-lg px-2 py-1 text-left hover:bg-muted"
                        aria-expanded={open}
                        onClick={() => setOpenUid(open ? null : field.uid)}
                      >
                        <span
                          className={cn(
                            "block truncate text-sm font-medium",
                            field.type === "SECTION_HEADING" && "font-semibold uppercase",
                          )}
                        >
                          {field.label || "Untitled field"}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1">
                          <Badge variant="outline">{FIELD_TYPES[field.type].label}</Badge>
                          {field.required && <Badge variant="secondary">Required</Badge>}
                          {role && <Badge variant="secondary">Card: {role.label}</Badge>}
                        </span>
                      </button>
                      <IconButton
                        label={open ? "Close" : "Edit"}
                        onClick={() => setOpenUid(open ? null : field.uid)}
                      >
                        <ChevronDownIcon
                          className={cn("transition-transform", open && "rotate-180")}
                        />
                      </IconButton>
                      <IconButton
                        label="Remove field"
                        onClick={() =>
                          change({ fields: fields.filter((f) => f.uid !== field.uid) })
                        }
                      >
                        <Trash2Icon />
                      </IconButton>
                    </div>
                    {open && (
                      <div className="border-t p-4">
                        <FieldEditor
                          field={field}
                          onChange={(patch) => updateField(field.uid, patch)}
                          roleTakenBy={(r) => roleTakenBy(r, field.uid)}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-wrap items-end gap-2 rounded-xl bg-muted/50 p-3">
              <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor="new-field-type">New field type</Label>
                <NativeSelect
                  id="new-field-type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as FieldType)}
                  className="w-full"
                >
                  {Object.entries(FIELD_TYPES).map(([type, info]) => (
                    <NativeSelectOption key={type} value={type}>
                      {info.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <Button className="min-h-11 md:min-h-9" onClick={addField}>
                <PlusIcon aria-hidden /> Add field
              </Button>
            </div>
          </section>
        </div>

        <aside
          aria-label="Live preview"
          className={cn(
            "min-w-0 rounded-xl border bg-background p-4 sm:p-6 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto",
            view === "edit" && "hidden lg:block",
          )}
        >
          <p className="mb-4 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Live preview
          </p>
          <SurveyForm
            title={draft.title || "Untitled survey"}
            intro={draft.intro || null}
            termsText={draft.termsText || null}
            fields={fields.map(toFormField)}
            idPrefix="preview"
            titleAs="h2"
          />
        </aside>
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  hint,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  multiline?: boolean;
}) {
  const id = `survey-${label.toLowerCase().replace(/\s+/g, "-")}`;
  const Control = multiline ? Textarea : Input;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Control
        id={id}
        value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
          onChange(e.target.value)
        }
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={multiline ? undefined : "h-11 md:h-9"}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
