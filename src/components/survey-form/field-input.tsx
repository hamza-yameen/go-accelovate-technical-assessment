"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { DAYS, IMAGE_TYPES } from "@/config/field-types";
import { FieldType } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import type { Answer, FormField } from "@/types/survey";
import { countWords } from "@/validators/answers";

// Choice values the form uses for "Other" and "N/A". They are turned into { other } and { na }.
const OTHER = "__other";
const NA = "__na";

const INPUT_TYPES: Partial<Record<FieldType, string>> = {
  [FieldType.NUMBER]: "number",
  [FieldType.EMAIL]: "email",
  [FieldType.PHONE]: "tel",
  [FieldType.URL]: "url",
};

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

type ControlProps = {
  field: FormField;
  id: string;
  answer: Answer | undefined;
  onChange: (answer: Answer | undefined) => void;
  describedBy?: string;
  invalid: boolean;
};

export function FieldInput({
  field,
  id,
  termsText,
  answer,
  onChange,
  onFile,
  onBlur,
  error,
  currentImage,
}: {
  field: FormField;
  id: string;
  termsText: string | null;
  answer: Answer | undefined;
  onChange: (answer: Answer | undefined) => void;
  onFile: (file: File | null) => void;
  onBlur: () => void;
  error?: string;
  currentImage?: string | null;
}) {
  const { type, label, helperText, required } = field;

  if (type === "SECTION_HEADING") {
    return (
      <div className="space-y-1 border-b pt-4 pb-2">
        <h2 className="text-lg font-semibold">{label}</h2>
        {helperText && <p className="text-sm text-muted-foreground">{helperText}</p>}
      </div>
    );
  }

  const helpId = helperText ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;
  const isGroup = type === "RADIO" || type === "MULTI_SELECT" || type === "TIME";
  const title = (
    <>
      {label}
      {required && (
        <span className="text-destructive" aria-hidden>
          {" "}
          *
        </span>
      )}
    </>
  );
  const props = { field, id, answer, onChange, describedBy, invalid: Boolean(error) };

  return (
    // The block takes focus when the form jumps to the first error.
    <div
      id={`${id}-block`}
      tabIndex={-1}
      className="space-y-2 outline-none"
      // Check the answer once focus leaves the whole field, not when moving between its parts.
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onBlur();
      }}
    >
      {isGroup ? (
        <p id={`${id}-label`} className="text-sm font-medium">
          {title}
        </p>
      ) : (
        type !== "TERMS" && (
          <Label htmlFor={id} className="leading-snug">
            {title}
          </Label>
        )
      )}
      {helperText && (
        <p id={helpId} className="text-sm text-muted-foreground">
          {helperText}
        </p>
      )}

      {type === "SELECT" || type === "DAY_OF_WEEK" ? (
        <SelectControl {...props} />
      ) : type === "RADIO" ? (
        <RadioControl {...props} />
      ) : type === "MULTI_SELECT" ? (
        <CheckboxesControl {...props} />
      ) : type === "TIME" ? (
        <TimeControl {...props} />
      ) : type === "TERMS" ? (
        <div className="space-y-3 rounded-lg border bg-muted/40 p-4">
          {termsText && <p className="text-sm whitespace-pre-line">{termsText}</p>}
          <CheckRow
            id={id}
            label={`${label}${required ? " *" : ""}`}
            checked={answer?.value === true}
            onChange={(on) => onChange(on ? { value: true } : undefined)}
            describedBy={describedBy}
            invalid={Boolean(error)}
          />
        </div>
      ) : type === "IMAGE" ? (
        <>
          {currentImage && (
            <p className="text-sm text-muted-foreground">
              Current image:{" "}
              <a
                href={`/api/files/${currentImage}`}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                view
              </a>
              . Choose a file only to replace it.
            </p>
          )}
          <Input
            id={id}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            onChange={(e) => onFile(e.target.files?.[0] ?? null)}
            aria-describedby={describedBy}
            aria-invalid={Boolean(error) || undefined}
            className="h-11"
          />
        </>
      ) : (
        <TextControl {...props} />
      )}

      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function TextControl({ field, id, answer, onChange, describedBy, invalid }: ControlProps) {
  const na = answer?.na === true;
  const text = typeof answer?.value === "string" ? answer.value : "";
  const maxWords = field.validation?.maxWords;
  const words = countWords(text);
  const common = {
    id,
    value: na ? "" : text,
    disabled: na,
    placeholder: field.placeholder ?? undefined,
    "aria-describedby": describedBy,
    "aria-invalid": invalid || undefined,
    "aria-required": field.required || undefined,
  };

  return (
    <>
      {field.type === "LONG_TEXT" ? (
        <Textarea {...common} rows={6} onChange={(e) => onChange({ value: e.target.value })} />
      ) : (
        <Input
          {...common}
          type={INPUT_TYPES[field.type] ?? "text"}
          inputMode={field.type === "NUMBER" ? "decimal" : undefined}
          onChange={(e) => onChange({ value: e.target.value })}
          className="h-11"
        />
      )}
      {maxWords && !na && (
        <p
          aria-live="polite"
          className={cn("text-xs", words > maxWords ? "text-destructive" : "text-muted-foreground")}
        >
          {words} / {maxWords} words
        </p>
      )}
      {field.allowNa && (
        <CheckRow
          id={`${id}-na`}
          label="Not applicable"
          checked={na}
          onChange={(on) => onChange(on ? { na: true } : undefined)}
        />
      )}
    </>
  );
}

// Dropdown or day of week. "Other" reveals a text box, "N/A" is a choice of its own.
function SelectControl({ field, id, answer, onChange, describedBy, invalid }: ControlProps) {
  const options =
    field.type === "DAY_OF_WEEK" ? DAYS.map((day) => ({ label: day, value: day })) : field.options;

  return (
    <>
      <NativeSelect
        id={id}
        value={choiceOf(answer)}
        onChange={(e) => onChange(answerFor(e.target.value))}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        aria-required={field.required || undefined}
        className="w-full"
      >
        <NativeSelectOption value="">Choose…</NativeSelectOption>
        {withExtras(field, options).map((c) => (
          <NativeSelectOption key={c.value} value={c.value}>
            {c.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <OtherInput field={field} answer={answer} onChange={onChange} invalid={invalid} />
    </>
  );
}

function RadioControl({ field, id, answer, onChange, describedBy, invalid }: ControlProps) {
  return (
    <>
      <RadioGroup
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        aria-required={field.required || undefined}
        value={choiceOf(answer)}
        onValueChange={(value) => onChange(answerFor(String(value)))}
        className="gap-0"
      >
        {withExtras(field, field.options).map((c) => (
          <div key={c.value} className="flex items-center gap-3">
            <RadioGroupItem
              id={`${id}-${c.value}`}
              value={c.value}
              aria-invalid={invalid || undefined}
            />
            <Label htmlFor={`${id}-${c.value}`} className="min-h-11 flex-1 font-normal">
              {c.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
      <OtherInput field={field} answer={answer} onChange={onChange} invalid={invalid} />
    </>
  );
}

// Checkboxes. Ticking N/A clears and locks the other choices.
function CheckboxesControl({ field, id, answer, onChange, describedBy, invalid }: ControlProps) {
  const na = answer?.na === true;
  const values = Array.isArray(answer?.value) ? answer.value : [];

  const toggle = (value: string, on: boolean) => {
    if (value === NA) return onChange(on ? { na: true } : undefined);
    if (value === OTHER) return onChange(on ? { value: values, other: "" } : { value: values });
    const next = on ? [...values, value] : values.filter((v) => v !== value);
    onChange({ value: next, other: answer?.other });
  };

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={describedBy}>
      {withExtras(field, field.options).map((c) => {
        const checked =
          c.value === NA
            ? na
            : c.value === OTHER
              ? answer?.other !== undefined
              : values.includes(c.value);
        return (
          <CheckRow
            key={c.value}
            id={`${id}-${c.value}`}
            label={c.label}
            checked={checked}
            disabled={na && c.value !== NA}
            onChange={(on) => toggle(c.value, on)}
            invalid={invalid}
          />
        );
      })}
      <OtherInput field={field} answer={answer} onChange={onChange} invalid={invalid} />
    </div>
  );
}

// Hour, minute and AM/PM. The answer is stored as 24-hour "HH:MM".
function TimeControl({ field, id, answer, onChange, describedBy, invalid }: ControlProps) {
  const [parts, setParts] = useState(() => {
    const match = /^(\d{2}):(\d{2})$/.exec(typeof answer?.value === "string" ? answer.value : "");
    if (!match) return { hour: "", minute: "", period: "" };
    const h = Number(match[1]);
    return { hour: String(h % 12 || 12), minute: match[2], period: h < 12 ? "AM" : "PM" };
  });

  const update = (next: Partial<typeof parts>) => {
    const p = { ...parts, ...next };
    setParts(p);
    if (!p.hour || !p.minute || !p.period) return onChange(undefined);
    const h = (Number(p.hour) % 12) + (p.period === "PM" ? 12 : 0);
    onChange({ value: `${String(h).padStart(2, "0")}:${p.minute}` });
  };

  const select = (part: keyof typeof parts, label: string, options: string[], empty: string) => (
    <NativeSelect
      id={part === "hour" ? id : `${id}-${part}`}
      aria-label={`${field.label}: ${label}`}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      value={parts[part]}
      onChange={(e) => update({ [part]: e.target.value })}
    >
      <NativeSelectOption value="">{empty}</NativeSelectOption>
      {options.map((o) => (
        <NativeSelectOption key={o} value={o}>
          {o}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-wrap gap-2">
      {select("hour", "hour", HOURS, "Hour")}
      {select("minute", "minutes", MINUTES, "Min")}
      {select("period", "AM or PM", ["AM", "PM"], "AM/PM")}
    </div>
  );
}

function OtherInput({
  field,
  answer,
  onChange,
  invalid,
}: Pick<ControlProps, "field" | "answer" | "onChange" | "invalid">) {
  if (answer?.other === undefined) return null;
  return (
    <Input
      value={answer.other}
      onChange={(e) => onChange({ ...answer, other: e.target.value })}
      aria-label={`${field.label}: please specify`}
      placeholder="Please specify"
      aria-invalid={invalid || undefined}
      className="h-11"
    />
  );
}

function withExtras(field: FormField, options: { label: string; value: string }[]) {
  return [
    ...options,
    ...(field.allowOther ? [{ label: "Other (please specify)", value: OTHER }] : []),
    ...(field.allowNa ? [{ label: "N/A", value: NA }] : []),
  ];
}

// Single-choice answer <-> the value shown in the dropdown or radio group.
function choiceOf(answer: Answer | undefined) {
  if (answer?.na) return NA;
  if (answer?.other !== undefined) return OTHER;
  return typeof answer?.value === "string" ? answer.value : "";
}

function answerFor(choice: string): Answer | undefined {
  if (choice === "") return undefined;
  if (choice === NA) return { na: true };
  if (choice === OTHER) return { other: "" };
  return { value: choice };
}

function CheckRow({
  id,
  label,
  checked,
  disabled,
  onChange,
  describedBy,
  invalid,
}: {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(on) => onChange(on)}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
      />
      <Label htmlFor={id} className="min-h-11 flex-1 font-normal">
        {label}
      </Label>
    </div>
  );
}
