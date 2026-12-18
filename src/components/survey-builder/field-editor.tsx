"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { canHaveRole, DISPLAY_ROLES, FIELD_TYPES, type Rule } from "@/config/field-types";
import type { FieldType } from "@/generated/prisma/enums";
import type { DisplayRole, FieldRules } from "@/types/survey";
import type { EditorField } from "./survey-editor";

const RULE_LABELS: Record<Rule, string> = {
  minLength: "Minimum characters",
  maxLength: "Maximum characters",
  maxWords: "Word limit",
  min: "Minimum value",
  max: "Maximum value",
  pattern: "Pattern (regular expression)",
};

// "Same week!" -> "same-week"
function slug(label: string) {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "option"
  );
}

export function FieldEditor({
  field,
  onChange,
  roleTakenBy,
}: {
  field: EditorField;
  onChange: (patch: Partial<EditorField>) => void;
  roleTakenBy: (role: DisplayRole) => string | null;
}) {
  const info = FIELD_TYPES[field.type];
  const id = `edit-${field.uid}`;
  const isHeading = field.type === "SECTION_HEADING";
  const isTerms = field.type === "TERMS";

  const setRule = (rule: keyof FieldRules, value: string | number | undefined) =>
    onChange({ validation: { ...field.validation, [rule]: value === "" ? undefined : value } });

  // New options get a value from their label. Saved options keep theirs, since answers store it.
  const setOptionLabel = (index: number, label: string) =>
    onChange({
      options: field.options.map((o, i) => {
        if (i !== index) return o;
        if (o.saved) return { ...o, label };
        const others = field.options.filter((_, j) => j !== i).map((x) => x.value);
        let value = slug(label);
        for (let n = 2; others.includes(value); n++) value = `${slug(label)}-${n}`;
        return { ...o, label, value };
      }),
    });

  const addOption = () => {
    const n = field.options.length + 1;
    const taken = field.options.map((o) => o.value);
    let value = `option-${n}`;
    for (let k = n + 1; taken.includes(value); k++) value = `option-${k}`;
    onChange({ options: [...field.options, { label: `Option ${n}`, value, saved: false }] });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${id}-label`}>{isHeading ? "Heading" : "Question"}</Label>
        <Input
          id={`${id}-label`}
          value={field.label}
          onChange={(e) => onChange({ label: e.target.value })}
          autoFocus={!field.saved}
          className="h-11 md:h-9"
        />
        <p className="text-xs text-muted-foreground">
          Answer key: <code>{field.key}</code>
          {field.saved ? " (fixed, old answers use it)" : " (set from the question until you save)"}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${id}-type`}>Type</Label>
        <NativeSelect
          id={`${id}-type`}
          value={field.type}
          onChange={(e) => onChange({ type: e.target.value as FieldType })}
          className="w-full"
        >
          {Object.entries(FIELD_TYPES).map(([type, t]) => (
            <NativeSelectOption key={type} value={type}>
              {t.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${id}-help`}>Helper text</Label>
        <Textarea
          id={`${id}-help`}
          value={field.helperText}
          onChange={(e) => onChange({ helperText: e.target.value })}
          rows={2}
        />
      </div>

      {info.hasPlaceholder && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-placeholder`}>Placeholder</Label>
          <Input
            id={`${id}-placeholder`}
            value={field.placeholder}
            onChange={(e) => onChange({ placeholder: e.target.value })}
            className="h-11 md:h-9"
          />
        </div>
      )}

      {!isHeading && (
        <div className="space-y-1">
          {!isTerms && (
            <SwitchRow
              id={`${id}-required`}
              label="Required"
              checked={field.required}
              onChange={(required) => onChange({ required })}
            />
          )}
          {info.hasOptions && (
            <SwitchRow
              id={`${id}-other`}
              label='Allow "Other (please specify)"'
              checked={field.allowOther}
              onChange={(allowOther) => onChange({ allowOther })}
            />
          )}
          {!isTerms && field.type !== "IMAGE" && (
            <SwitchRow
              id={`${id}-na`}
              label='Allow "N/A"'
              checked={field.allowNa}
              onChange={(allowNa) => onChange({ allowNa })}
            />
          )}
        </div>
      )}

      {info.hasOptions && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Options</legend>
          {field.options.map((option, index) => (
            <div key={index} className="flex items-center gap-1">
              <Input
                value={option.label}
                onChange={(e) => setOptionLabel(index, e.target.value)}
                aria-label={`Option ${index + 1}`}
                className="h-11 md:h-9"
              />
              <IconButton
                label={`Remove option ${index + 1}`}
                onClick={() => onChange({ options: field.options.filter((_, i) => i !== index) })}
              >
                <XIcon />
              </IconButton>
            </div>
          ))}
          <Button variant="outline" className="min-h-11 md:min-h-8" onClick={addOption}>
            <PlusIcon aria-hidden /> Add option
          </Button>
        </fieldset>
      )}

      {info.rules && (
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium">Validation</legend>
          {info.rules.map((rule) =>
            rule === "pattern" ? (
              <div key={rule} className="space-y-3 sm:col-span-2">
                <div className="space-y-2">
                  <Label htmlFor={`${id}-pattern`}>{RULE_LABELS.pattern}</Label>
                  <Input
                    id={`${id}-pattern`}
                    value={field.validation.pattern ?? ""}
                    onChange={(e) => setRule("pattern", e.target.value)}
                    placeholder="^\d{5}$"
                    className="h-11 font-mono md:h-9"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${id}-pattern-message`}>
                    Message when it doesn&apos;t match
                  </Label>
                  <Input
                    id={`${id}-pattern-message`}
                    value={field.validation.patternMessage ?? ""}
                    onChange={(e) => setRule("patternMessage", e.target.value)}
                    className="h-11 md:h-9"
                  />
                </div>
              </div>
            ) : (
              <div key={rule} className="space-y-2">
                <Label htmlFor={`${id}-${rule}`}>{RULE_LABELS[rule]}</Label>
                <Input
                  id={`${id}-${rule}`}
                  type="number"
                  inputMode="numeric"
                  value={field.validation[rule] ?? ""}
                  onChange={(e) =>
                    setRule(rule, e.target.value === "" ? undefined : Number(e.target.value))
                  }
                  className="h-11 md:h-9"
                />
              </div>
            ),
          )}
        </fieldset>
      )}

      {field.type === "IMAGE" && (
        <p className="text-sm text-muted-foreground">Accepts PNG, JPG or WEBP up to 2 MB.</p>
      )}
      {isTerms && (
        <p className="text-sm text-muted-foreground">
          Shows the survey&apos;s terms text above an &quot;I agree&quot; checkbox. Always required.
        </p>
      )}

      {!isHeading && !isTerms && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-role`}>Show on the home-page card as</Label>
          <NativeSelect
            id={`${id}-role`}
            value={field.displayRole ?? ""}
            onChange={(e) =>
              onChange({ displayRole: (e.target.value || null) as DisplayRole | null })
            }
            className="w-full"
          >
            <NativeSelectOption value="">Nothing (only in Read more)</NativeSelectOption>
            {DISPLAY_ROLES.filter((r) => canHaveRole(field.type, r.value)).map((r) => {
              const takenBy = r.many ? null : roleTakenBy(r.value);
              return (
                <NativeSelectOption key={r.value} value={r.value} disabled={Boolean(takenBy)}>
                  {r.label}
                  {takenBy ? ` (used by "${takenBy}")` : ""}
                </NativeSelectOption>
              );
            })}
          </NativeSelect>
        </div>
      )}
    </div>
  );
}

function SwitchRow({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <Label htmlFor={id}>{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={(on) => onChange(on)} />
    </div>
  );
}

export function IconButton({
  label,
  children,
  ...props
}: { label: string } & Omit<React.ComponentProps<typeof Button>, "aria-label">) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} className="size-11 md:size-8" {...props}>
      {children}
    </Button>
  );
}
