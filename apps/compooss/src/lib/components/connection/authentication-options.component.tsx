"use client";

import {
  type AuthMethod,
  type ConnectionStringParts,
  getAuthMethod,
  getConnectionOption,
  getCredentials,
  getMechanismProperties,
  setAuthMethod,
  setConnectionOption,
  setCredentials,
  setMechanismProperty,
} from "@/lib/utils/connection-uri.util";
import { cn, Input } from "@compooss/ui";
import { Info } from "lucide-react";
import { useId } from "react";
import { ChoiceGroup } from "./choice-group.component";

type Props = {
  parts: ConnectionStringParts;
  onChange: (parts: ConnectionStringParts) => void;
};

const METHODS: { value: AuthMethod; label: string }[] = [
  { value: "password", label: "Username/Password" },
  { value: "oidc", label: "OIDC" },
  { value: "x509", label: "X.509" },
  { value: "kerberos", label: "Kerberos" },
  { value: "ldap", label: "LDAP" },
  { value: "aws", label: "AWS IAM" },
];

const SCRAM_MECHANISMS = [
  { value: "DEFAULT", label: "Default" },
  { value: "SCRAM-SHA-1", label: "SCRAM-SHA-1" },
  { value: "SCRAM-SHA-256", label: "SCRAM-SHA-256" },
] as const;

const CANONICALIZE_OPTIONS = [
  { value: "none", label: "None" },
  { value: "forward", label: "Forward" },
  { value: "forwardAndReverse", label: "Forward and reverse" },
] as const;

const OIDC_ENVIRONMENTS = [
  { value: "azure", label: "Azure" },
  { value: "gcp", label: "GCP" },
  { value: "k8s", label: "Kubernetes" },
] as const;

const LABEL = "text-[13px] font-medium text-foreground";

const Field: React.FC<{
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string | null;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "password";
  placeholder?: string;
}> = ({ label, optional, hint, error, value, onChange, type = "text", placeholder }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={cn(LABEL, "mb-2 flex items-baseline gap-1.5")}>
        {label}
        {optional && (
          <span className="text-xs font-normal text-muted-foreground">Optional</span>
        )}
      </label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete={type === "password" ? "new-password" : "off"}
        aria-invalid={!!error}
        className={cn(
          error && "border-destructive focus:border-destructive focus:ring-destructive/30",
        )}
      />
      {error ? (
        <p className="mt-1 text-xs text-destructive">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
};

const Choice: React.FC<{ label: string; children: React.ReactNode; hint?: string }> = ({
  label,
  children,
  hint,
}) => (
  <div>
    <p className={cn(LABEL, "mb-2")}>{label}</p>
    {children}
    {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
  </div>
);

const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex items-start gap-2 rounded-sm border border-border bg-secondary/50 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
    <div className="min-w-0 space-y-1">{children}</div>
  </div>
);

const Code: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <code className="font-mono text-foreground">{children}</code>
);

/**
 * Authentication method and its settings, mirroring Compass. Everything is
 * written into the connection string: credentials, authMechanism, authSource
 * and authMechanismProperties.
 */
export const AuthenticationOptions: React.FC<Props> = ({ parts, onChange: update }) => {
  const method = getAuthMethod(parts);
  const { username, password } = getCredentials(parts);
  const properties = getMechanismProperties(parts);

  const setUsername = (value: string) =>
    update(setCredentials(parts, { username: value, password }));
  const setPassword = (value: string) =>
    update(setCredentials(parts, { username, password: value }));
  const setOption = (name: string, value: string) =>
    update(setConnectionOption(parts, name, value || undefined));
  const setProperty = (key: string, value: string) =>
    update(setMechanismProperty(parts, key, value));

  const missingUsername =
    password && !username ? "Enter the username this password belongs to." : null;

  return (
    <div className="space-y-5">
      <Choice label="Authentication method">
        <ChoiceGroup
          label="Authentication method"
          options={METHODS}
          value={method}
          onChange={(next) => update(setAuthMethod(parts, next))}
          className="grid grid-cols-3"
          itemClassName="px-2"
        />
      </Choice>

      {method === "password" && (
        <PasswordFields
          parts={parts}
          username={username}
          password={password}
          usernameError={missingUsername}
          onUsername={setUsername}
          onPassword={setPassword}
          onOption={setOption}
        />
      )}

      {method === "ldap" && (
        <>
          <Field label="Username" value={username} onChange={setUsername} error={missingUsername} />
          <Field label="Password" type="password" value={password} onChange={setPassword} />
        </>
      )}

      {method === "x509" && (
        <Note>
          <p>
            X.509 signs in with the client certificate sent over TLS. Add{" "}
            <Code>tls=true</Code> and <Code>tlsCertificateKeyFile=/path/to/client.pem</Code>{" "}
            to the connection string.
          </p>
          <p>The path is read on the machine running Compooss.</p>
        </Note>
      )}

      {method === "kerberos" && (
        <>
          <Field
            label="Principal"
            value={username}
            onChange={setUsername}
            placeholder="user@EXAMPLE.COM"
          />
          <Field
            label="Service name"
            optional
            value={properties.SERVICE_NAME ?? ""}
            onChange={(v) => setProperty("SERVICE_NAME", v)}
            placeholder="mongodb"
          />
          <Choice label="Canonicalize host name">
            <ChoiceGroup
              label="Canonicalize host name"
              options={CANONICALIZE_OPTIONS}
              value={
                CANONICALIZE_OPTIONS.find(
                  (o) => o.value === properties.CANONICALIZE_HOST_NAME,
                )?.value ?? "none"
              }
              onChange={(v) => setProperty("CANONICALIZE_HOST_NAME", v === "none" ? "" : v)}
            />
          </Choice>
          <Field
            label="Service realm"
            optional
            value={properties.SERVICE_REALM ?? ""}
            onChange={(v) => setProperty("SERVICE_REALM", v)}
          />
          <Note>
            <p>
              Kerberos needs the optional <Code>kerberos</Code> package installed
              with Compooss, and a Kerberos ticket on the machine running it.
            </p>
          </Note>
        </>
      )}

      {method === "oidc" && (
        <OidcFields
          parts={parts}
          username={username}
          properties={properties}
          onChange={update}
          onUsername={setUsername}
          onProperty={setProperty}
        />
      )}

      {method === "aws" && (
        <Note>
          <p>
            The driver takes AWS credentials only from the machine running
            Compooss: the <Code>AWS_ACCESS_KEY_ID</Code>,{" "}
            <Code>AWS_SECRET_ACCESS_KEY</Code> and <Code>AWS_SESSION_TOKEN</Code>{" "}
            environment variables, a shared credentials profile, or an EC2, ECS
            or EKS role. Keys can&apos;t go in the connection string.
          </p>
          <p>
            It also needs the optional <Code>@aws-sdk/credential-providers</Code>{" "}
            package installed with Compooss.
          </p>
        </Note>
      )}
    </div>
  );
};

const PasswordFields: React.FC<{
  parts: ConnectionStringParts;
  username: string;
  password: string;
  usernameError: string | null;
  onUsername: (value: string) => void;
  onPassword: (value: string) => void;
  onOption: (name: string, value: string) => void;
}> = ({ parts, username, password, usernameError, onUsername, onPassword, onOption }) => {
  const mechanism =
    SCRAM_MECHANISMS.find(
      (m) => m.value === getConnectionOption(parts, "authMechanism")?.toUpperCase(),
    )?.value ?? "DEFAULT";
  const scramError =
    mechanism !== "DEFAULT" && !username ? `${mechanism} needs a username.` : null;

  return (
    <>
      <Field
        label="Username"
        optional
        value={username}
        onChange={onUsername}
        error={usernameError ?? scramError}
      />
      <Field label="Password" optional type="password" value={password} onChange={onPassword} />
      <Field
        label="Authentication database"
        optional
        value={getConnectionOption(parts, "authSource") ?? ""}
        onChange={(v) => onOption("authSource", v)}
        placeholder="admin"
        hint="Where the user is defined. Defaults to the database in the connection string, or admin."
      />
      <Choice
        label="Authentication mechanism"
        hint={
          mechanism === "DEFAULT"
            ? "Uses SCRAM-SHA-256 when the server supports it, otherwise SCRAM-SHA-1."
            : undefined
        }
      >
        <ChoiceGroup
          label="Authentication mechanism"
          options={SCRAM_MECHANISMS}
          value={mechanism}
          onChange={(v) => onOption("authMechanism", v === "DEFAULT" ? "" : v)}
        />
      </Choice>
    </>
  );
};

const OidcFields: React.FC<{
  parts: ConnectionStringParts;
  username: string;
  properties: Record<string, string>;
  onChange: (parts: ConnectionStringParts) => void;
  onUsername: (value: string) => void;
  onProperty: (key: string, value: string) => void;
}> = ({ parts, username, properties, onChange, onUsername, onProperty }) => {
  const environment = OIDC_ENVIRONMENTS.find(
    (e) => e.value === properties.ENVIRONMENT?.toLowerCase(),
  )?.value;
  const needsTokenResource = environment === "azure" || environment === "gcp";

  // Only Azure takes a username, and Kubernetes has no token resource, so
  // switching drops what the new environment would reject.
  const setEnvironment = (next: (typeof OIDC_ENVIRONMENTS)[number]["value"]) => {
    let updated = setMechanismProperty(parts, "ENVIRONMENT", next);
    if (next !== "azure") {
      updated = setCredentials(updated, { username: "", password: "" });
    }
    if (next === "k8s") {
      updated = setMechanismProperty(updated, "TOKEN_RESOURCE", undefined);
    }
    onChange(updated);
  };

  return (
    <>
      <Note>
        <p>
          The driver runs on the Compooss server, so it can&apos;t open a browser
          to sign you in. It signs in with the workload identity of the machine
          running Compooss.
        </p>
      </Note>
      <Choice
        label="Environment"
        hint={
          environment === "k8s"
            ? "Uses the service account token mounted in the pod."
            : environment
              ? undefined
              : "Pick where Compooss runs."
        }
      >
        <ChoiceGroup
          label="Environment"
          options={OIDC_ENVIRONMENTS}
          value={environment}
          onChange={setEnvironment}
        />
      </Choice>
      {needsTokenResource && (
        <Field
          label="Token resource"
          value={properties.TOKEN_RESOURCE ?? ""}
          onChange={(v) => onProperty("TOKEN_RESOURCE", v)}
          placeholder={environment === "azure" ? "api://<application id>" : "audience"}
          hint="The audience the cluster accepts tokens for."
        />
      )}
      {environment === "azure" && (
        <Field
          label="Client ID"
          optional
          value={username}
          onChange={onUsername}
          hint="For a user-assigned managed identity."
        />
      )}
    </>
  );
};
