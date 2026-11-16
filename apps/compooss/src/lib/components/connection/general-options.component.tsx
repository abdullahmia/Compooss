"use client";

import { CONNECTION_SCHEMES } from "@/lib/constants";
import {
  addConnectionHost,
  type ConnectionStringParts,
  getConnectionOption,
  setConnectionOption,
  setConnectionScheme,
  validateHost,
} from "@/lib/utils/connection-uri.util";
import { Checkbox, cn, IconButton, Input } from "@compooss/ui";
import { Minus, Plus } from "lucide-react";
import { ChoiceGroup } from "./choice-group.component";

type Props = {
  parts: ConnectionStringParts;
  onChange: (parts: ConnectionStringParts) => void;
};

// These would end the host list or start credentials if written into the URI.
const HOST_DELIMITERS = /[\s/?@,]/g;

const SCHEME_OPTIONS = CONNECTION_SCHEMES.map((s) => ({
  value: s.value,
  label: s.value,
}));

/** Scheme, hosts and direct connection. */
export const GeneralOptions: React.FC<Props> = ({ parts, onChange: update }) => {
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
        <p className="mb-2 text-[13px] font-medium text-foreground">
          Connection string scheme
        </p>
        <ChoiceGroup
          label="Connection string scheme"
          options={SCHEME_OPTIONS}
          value={parts.scheme}
          onChange={(scheme) => update(setConnectionScheme(parts, scheme))}
          className="grid grid-cols-2"
          itemClassName="py-2.5 font-mono text-sm"
        />
        <p className="mt-2 text-xs text-muted-foreground">
          {CONNECTION_SCHEMES.find((s) => s.value === parts.scheme)?.description}
        </p>
      </div>

      <div>
        <p className="mb-2 text-[13px] font-medium text-foreground">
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
                  <p className="mt-1 text-xs text-destructive">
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
            <span className="block text-[13px] font-medium text-foreground">
              Direct connection
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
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
