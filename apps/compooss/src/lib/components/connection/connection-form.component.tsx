"use client";

import {
  ConnectionFormSchema,
  type TConnectionForm,
} from "@/lib/schemas/connection.schema";
import type { ConnectionTestResult } from "@compooss/types";
import { Button, cn, Input, inputVariants, Toggle } from "@compooss/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Plug2, XCircle } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AdvancedConnectionOptions } from "./advanced-connection-options.component";
import { ColorPicker } from "./color-picker.component";

type Props = {
  defaultValues?: Partial<TConnectionForm>;
  onSubmit: (data: TConnectionForm) => Promise<void>;
  onTest: (uri: string) => Promise<ConnectionTestResult>;
  /** Shown in edit mode, to go back to a new connection. */
  onCancel?: () => void;
  isConnecting?: boolean;
  editMode?: boolean;
  submitError?: string | null;
};

const LABEL = "block text-[13px] font-medium text-foreground";
const HINT = "text-xs text-muted-foreground";

const SettingRow: React.FC<{
  title: string;
  description: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="flex items-center justify-between gap-6">
    <div className="min-w-0">
      <p className={LABEL}>{title}</p>
      <p className={cn(HINT, "mt-0.5")}>{description}</p>
    </div>
    {children}
  </div>
);

const Banner: React.FC<{ ok: boolean; children: React.ReactNode }> = ({
  ok,
  children,
}) => (
  <div
    role={ok ? "status" : "alert"}
    className={cn(
      "flex items-start gap-2 rounded-sm border px-3 py-2.5 text-xs",
      ok
        ? "border-success/20 bg-success/5 text-success"
        : "border-destructive/20 bg-destructive/5 text-destructive",
    )}
  >
    {ok ? (
      <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" />
    ) : (
      <XCircle className="mt-px h-3.5 w-3.5 shrink-0" />
    )}
    <span className="min-w-0 break-words">{children}</span>
  </div>
);

export const ConnectionForm: React.FC<Props> = ({
  defaultValues,
  onSubmit,
  onTest,
  onCancel,
  isConnecting,
  editMode,
  submitError,
}) => {
  const [testResult, setTestResult] = useState<
    (ConnectionTestResult & { uri: string }) | null
  >(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<TConnectionForm>({
    resolver: zodResolver(ConnectionFormSchema),
    defaultValues: {
      connectionString: "mongodb://localhost:27017",
      connectionName: "",
      isFavorite: false,
      readOnly: false,
      authType: "default",
      ...defaultValues,
    },
  });

  const isFavorite = useWatch({ control: form.control, name: "isFavorite" });
  const colorValue = useWatch({ control: form.control, name: "color" });
  const readOnly = useWatch({ control: form.control, name: "readOnly" });
  const connectionString = useWatch({
    control: form.control,
    name: "connectionString",
  });
  const connectionStringField = form.register("connectionString");

  // A result only describes the URI it tested, so editing the URI hides it.
  const shownTest = testResult?.uri === connectionString ? testResult : null;

  const handleTest = async () => {
    const uri = form.getValues("connectionString");
    if (!uri) return;
    setIsTesting(true);
    setTestResult(null);
    try {
      setTestResult({ ...(await onTest(uri)), uri });
    } catch {
      setTestResult({ ok: false, message: "Test failed", uri });
    } finally {
      setIsTesting(false);
    }
  };

  const handleFormSubmit = async (data: TConnectionForm) => {
    setTestResult(null);
    setIsSubmitting(true);
    try {
      await onSubmit(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleFormSubmit)}
      className="rounded-lg border border-border bg-card"
    >
      <div className="space-y-6 p-6">
        <div className="space-y-2">
          <label htmlFor="connectionString" className={LABEL}>
            Connection string
          </label>
          <textarea
            id="connectionString"
            {...connectionStringField}
            onChange={(e) => {
              // Pasted URIs often end in a newline, which a URI can't hold.
              if (/[\r\n]/.test(e.target.value)) {
                e.target.value = e.target.value.replace(/[\r\n]+/g, "");
              }
              connectionStringField.onChange(e);
            }}
            rows={2}
            placeholder="mongodb://localhost:27017"
            spellCheck={false}
            autoComplete="off"
            aria-invalid={!!form.formState.errors.connectionString}
            onKeyDown={(e) => {
              // A URI is one line, so Enter connects as it would in an input.
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            className={cn(
              inputVariants({ variant: "default", inputSize: "lg" }),
              "block w-full font-mono text-[13px] resize-none break-all field-sizing-content min-h-16",
            )}
          />
          {form.formState.errors.connectionString ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.connectionString.message}
            </p>
          ) : (
            <p className={HINT}>
              Paste it from Atlas or your provider, or set hosts in the options
              below
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="connectionName" className={LABEL}>
            Name
          </label>
          <Input
            hookForm={
              form as unknown as import("react-hook-form").UseFormReturn<
                Record<string, unknown>
              >
            }
            name="connectionName"
            placeholder="Local dev, Staging cluster…"
            variant="default"
            inputSize="lg"
            autoComplete="off"
            className="w-full"
            // A name isn't code, so it drops the input's mono for the theme font.
            style={{ fontFamily: "inherit" }}
          />
        </div>

        <div className="space-y-4 border-t border-border pt-6">
          <SettingRow
            title="Color"
            description="Tags it in the list and top bar"
          >
            <ColorPicker
              value={colorValue}
              onChange={(c) => form.setValue("color", c)}
            />
          </SettingRow>
          <SettingRow
            title="Favorite"
            description="Keeps it at the top of your saved connections"
          >
            <Toggle
              label="Favorite"
              checked={isFavorite}
              onChange={(checked) => form.setValue("isFavorite", checked)}
            />
          </SettingRow>
          <SettingRow
            title="Read-only"
            description="Blocks inserts, edits, deletes and drops"
          >
            <Toggle
              label="Read-only"
              checked={readOnly ?? false}
              onChange={(checked) => form.setValue("readOnly", checked)}
            />
          </SettingRow>
        </div>

        <div className="border-t border-border pt-5">
          <AdvancedConnectionOptions
            uri={connectionString}
            onUriChange={(uri) =>
              form.setValue("connectionString", uri, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          />
        </div>

        {(shownTest || submitError) && (
          <div className="space-y-2">
            {shownTest && (
              <Banner ok={shownTest.ok}>
                {shownTest.message}
                {shownTest.ok && shownTest.serverInfo?.version && (
                  <span className="text-muted-foreground">
                    {" "}
                    · MongoDB {shownTest.serverInfo.version}
                  </span>
                )}
              </Banner>
            )}
            {submitError && <Banner ok={false}>{submitError}</Banner>}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-border px-6 py-4">
        <Button
          variant="outline"
          type="button"
          onClick={handleTest}
          disabled={isTesting || !connectionString}
          loading={isTesting}
        >
          {isTesting ? "Testing…" : "Test connection"}
        </Button>

        <div className="flex-1" />

        {onCancel && (
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={isSubmitting || isConnecting}
          loading={isSubmitting || isConnecting}
          icon={<Plug2 className="h-3.5 w-3.5" />}
        >
          {editMode ? "Save & connect" : "Connect"}
        </Button>
      </div>
    </form>
  );
};
