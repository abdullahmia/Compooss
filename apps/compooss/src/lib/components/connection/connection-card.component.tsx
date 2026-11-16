"use client";

import { connectionHosts } from "@/lib/utils/connection-uri.util";
import type { SavedConnection } from "@compooss/types";
import { cn, IconButton } from "@compooss/ui";
import { differenceInMinutes, format } from "date-fns";
import { Database, Loader2, Lock, Pencil, Star, Trash2 } from "lucide-react";

/** Short enough for the row's time slot, e.g. "17 min ago" or "Mar 4, 2026". */
function formatLastUsed(iso: string): string {
  const minutes = differenceInMinutes(new Date(), new Date(iso));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return format(new Date(iso), "MMM d, yyyy");
}

type Props = {
  connection: SavedConnection;
  onConnect: (connection: SavedConnection) => void;
  onEdit: (connection: SavedConnection) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  isConnecting?: boolean;
  isEditing?: boolean;
};

export const ConnectionCard: React.FC<Props> = ({
  connection,
  onConnect,
  onEdit,
  onDelete,
  onToggleFavorite,
  isConnecting,
  isEditing,
}) => {
  return (
    <div
      className={cn(
        "group relative flex items-center gap-3 rounded-md px-3 py-2 transition-colors hover:bg-secondary/70 focus-within:bg-secondary/70",
        isEditing && "bg-secondary ring-1 ring-inset ring-primary/40",
      )}
    >
      {/* Covers the row, so a click anywhere outside the actions connects. */}
      <button
        type="button"
        onClick={() => onConnect(connection)}
        disabled={isConnecting}
        aria-label={`Connect to ${connection.name}`}
        className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />

      <span className="pointer-events-none flex h-4 w-4 shrink-0 items-center justify-center">
        {connection.color ? (
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: connection.color }}
          />
        ) : (
          <Database className="h-3.5 w-3.5 text-muted-foreground" />
        )}
      </span>

      <span className="pointer-events-none min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-medium text-foreground">
            {connection.name}
          </span>
          {connection.isFavorite && (
            <Star
              className="h-3 w-3 shrink-0 fill-warning text-warning"
              aria-label="Favorite"
            />
          )}
          {connection.readOnly && (
            <Lock
              className="h-3 w-3 shrink-0 text-warning"
              aria-label="Read-only"
            />
          )}
          {connection.label && (
            <span className="shrink-0 rounded-sm border border-border px-1 text-[11px] leading-4 text-muted-foreground">
              {connection.label}
            </span>
          )}
        </span>
        <span className="block truncate font-mono text-xs text-muted-foreground">
          {connectionHosts(connection.uri)}
        </span>
      </span>

      {/* Last used, swapped for the actions on hover or keyboard focus. */}
      <span className="relative flex h-7 w-[88px] shrink-0 items-center justify-end">
        {isConnecting ? (
          <Loader2
            className="h-3.5 w-3.5 animate-spin text-primary"
            aria-label="Connecting"
          />
        ) : (
          <>
            <span className="pointer-events-none truncate text-xs tabular-nums text-muted-foreground transition-opacity group-hover:opacity-0 group-focus-within:opacity-0">
              {isEditing
                ? "Editing"
                : connection.lastUsedAt
                  ? formatLastUsed(connection.lastUsedAt)
                  : "Never used"}
            </span>
            <span className="absolute inset-y-0 right-0 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <IconButton
                type="button"
                icon={
                  <Star
                    className={cn(
                      "h-3.5 w-3.5",
                      connection.isFavorite && "fill-warning text-warning",
                    )}
                  />
                }
                label={connection.isFavorite ? "Unfavorite" : "Favorite"}
                onClick={() => onToggleFavorite(connection.id)}
              />
              <IconButton
                type="button"
                icon={<Pencil className="h-3.5 w-3.5" />}
                label="Edit"
                onClick={() => onEdit(connection)}
              />
              <IconButton
                type="button"
                variant="danger"
                icon={<Trash2 className="h-3.5 w-3.5" />}
                label="Remove"
                onClick={() => onDelete(connection.id)}
              />
            </span>
          </>
        )}
      </span>
    </div>
  );
};
