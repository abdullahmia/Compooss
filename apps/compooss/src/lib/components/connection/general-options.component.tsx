"use client";

import { CONNECTION_SCHEMES } from "@/lib/constants";
import {
  addConnectionHost,
  type ConnectionStringParts,
  formatConnectionString,
  getConnectionOption,
  parseConnectionString,
  setConnectionOption,
  setConnectionScheme,
  validateHost,
} from "@/lib/utils/connection-uri.util";
import { Checkbox, cn, IconButton, Input } from "@compooss/ui";
import { Minus, Plus } from "lucide-react";

type Props = {
  uri: string;
  onUriChange: (uri: string) => void;
};

// These would end the host list or start credentials if written into the URI.
const HOST_DELIMITERS = /[\s/?@,]/g;

/**
 * Scheme, hosts and direct connection, read from and written back into the
 * connection string, which stays the single source of truth.
 */
export const GeneralOptions: React.FC<Props> = ({ uri, onUriChange }) => {
  const parts = parseConnectionString(uri);

  if (!parts) {
    return (
      <p className="text-xs text-muted-foreground">
        Enter a connection string that starts with{" "}
        <code className="font-mono text-foreground">mongodb://</code> or{" "}
        <code className="font-mono text-foreground">mongodb+srv://</code> to
        edit these options.
      </p>
    );
  }

  const update = (next: ConnectionStringParts) =>
    onUriChange(formatConnectionString(next));

  const isSrv = parts.scheme === "mongodb+srv";
  const directConnection =
    getConnectionOption(parts, "directConnection")?.toLowerCase() === "true";

  const setHost = (index: number, value: string) =>
    update({
      ...parts,
      hosts: parts.hosts.map((host, i) =>
        i === index ? value.replace(HOST_DELIMITERS, "") : host,
      ),
    });

  const removeHost = (index: number) =>
    update({ ...parts, hosts: parts.hosts.filter((_, i) => i !== index) });

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2">
          Connection String Scheme
        </p>
        <div
          role="radiogroup"
          aria-label="Connection string scheme"
          className="grid grid-cols-2 gap-2"
        >
          {CONNECTION_SCHEMES.map((scheme) => (
            <button
              key={scheme.value}
              type="button"
              role="radio"
              aria-checked={parts.scheme === scheme.value}
              onClick={() => update(setConnectionScheme(parts, scheme.value))}
              className={cn(
                "px-3 py-2.5 rounded-sm border text-sm font-mono font-medium transition-colors",
                parts.scheme === scheme.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-secondary text-foreground hover:border-primary/50",
              )}
            >
              {scheme.value}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground mt-1.5">
          {CONNECTION_SCHEMES.find((s) => s.value === parts.scheme)?.description}
        </p>
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2">
          {isSrv ? "Hostname" : parts.hosts.length > 1 ? "Hosts" : "Host"}
        </p>
        <div className="space-y-2">
          {parts.hosts.map((host, index) => {
            const error = validateHost(host, parts.scheme);
            return (
              <div key={index}>
                <div className="flex items-center gap-1">
                  <Input
                    value={host}
                    onChange={(e) => setHost(index, e.target.value)}
                    placeholder={
                      isSrv ? "cluster0.example.mongodb.net" : "localhost:27017"
                    }
                    aria-label={isSrv ? "Hostname" : `Host ${index + 1}`}
                    aria-invalid={!!error}
                    spellCheck={false}
                    autoComplete="off"
                    className={cn(
                      "flex-1",
                      error &&
                        "border-destructive focus:border-destructive focus:ring-destructive/30",
                    )}
                  />
                  {!isSrv && (
                    <IconButton
                      type="button"
                      icon={<Plus className="h-3.5 w-3.5" />}
                      label="Add host"
                      onClick={() => update(addConnectionHost(parts, index))}
                    />
                  )}
                  {!isSrv && parts.hosts.length > 1 && (
                    <IconButton
                      type="button"
                      variant="danger"
                      icon={<Minus className="h-3.5 w-3.5" />}
                      label="Remove host"
                      onClick={() => removeHost(index)}
                    />
                  )}
                </div>
                {error && (
                  <p className="mt-1 ms-0.5 text-[11px] text-destructive">
                    {error}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* The driver only allows a direct connection to a single, non-SRV host. */}
      {!isSrv && parts.hosts.length === 1 && (
        <label className="flex items-start gap-2.5 cursor-pointer">
          <Checkbox
            checked={directConnection}
            onChange={(e) =>
              update(
                setConnectionOption(
                  parts,
                  "directConnection",
                  e.target.checked ? "true" : undefined,
                ),
              )
            }
            className="mt-0.5"
          />
          <span>
            <span className="block text-xs font-medium text-foreground">
              Direct Connection
            </span>
            <span className="block text-[11px] text-muted-foreground mt-0.5">
              Send every operation to this host instead of discovering the
              replica set it belongs to. Use it to reach a single member, such
              as a secondary.
            </span>
          </span>
        </label>
      )}
    </div>
  );
};
