"use client";

import type { SavedConnection } from "@compooss/types";
import { cn } from "@compooss/ui";
import { Search, Star, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ConnectionCard } from "./connection-card.component";

type Props = {
  connections: SavedConnection[];
  onConnect: (connection: SavedConnection) => void;
  onEdit: (connection: SavedConnection) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  connectingId?: string | null;
  editingId?: string | null;
};

export const ConnectionList: React.FC<Props> = ({
  connections,
  onConnect,
  onEdit,
  onDelete,
  onToggleFavorite,
  connectingId,
  editingId,
}) => {
  const [search, setSearch] = useState("");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const filtered = useMemo(() => {
    let result = connections;

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.label && c.label.toLowerCase().includes(q)),
      );
    }

    if (showFavoritesOnly) {
      result = result.filter((c) => c.isFavorite);
    }

    return [...result].sort((a, b) => {
      const aTime = a.lastUsedAt ? new Date(a.lastUsedAt).getTime() : 0;
      const bTime = b.lastUsedAt ? new Date(b.lastUsedAt).getTime() : 0;
      return bTime - aTime;
    });
  }, [connections, search, showFavoritesOnly]);

  const favorites = useMemo(
    () => filtered.filter((c) => c.isFavorite),
    [filtered],
  );
  const recent = useMemo(
    () =>
      filtered
        .filter((c) => c.lastUsedAt && !c.isFavorite)
        .slice(0, 5),
    [filtered],
  );
  const rest = useMemo(
    () =>
      filtered.filter(
        (c) =>
          !c.isFavorite &&
          !recent.some((r) => r.id === c.id),
      ),
    [filtered, recent],
  );

  const renderRows = (items: SavedConnection[]) => (
    <div className="space-y-0.5">
      {items.map((conn) => (
        <ConnectionCard
          key={conn.id}
          connection={conn}
          onConnect={onConnect}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleFavorite={onToggleFavorite}
          isConnecting={connectingId === conn.id}
          isEditing={editingId === conn.id}
        />
      ))}
    </div>
  );

  const renderSection = (title: string, items: SavedConnection[]) => {
    if (items.length === 0) return null;
    return (
      <section aria-label={title}>
        <h3 className="flex items-center justify-between px-3 pb-1 text-xs font-medium text-muted-foreground">
          {title}
          <span className="font-mono font-normal tabular-nums">
            {items.length}
          </span>
        </h3>
        {renderRows(items)}
      </section>
    );
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-3">
        <div className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search"
            aria-label="Search saved connections"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 w-full rounded-sm border border-border bg-secondary pl-8 pr-8 text-[13px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              className="absolute right-2 text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setSearch("")}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
          aria-pressed={showFavoritesOnly}
          title={showFavoritesOnly ? "Show all" : "Favorites only"}
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border transition-colors",
            showFavoritesOnly
              ? "border-warning/30 bg-warning/10 text-warning"
              : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <Star
            className={cn("h-3.5 w-3.5", showFavoritesOnly && "fill-warning")}
          />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-2 pb-3">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[13px] font-medium text-foreground">
              {search ? "No connections match" : "No favorites yet"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {search
                ? "Search looks at names and labels"
                : "Star a connection to keep it here"}
            </p>
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-3 text-xs text-primary transition-colors hover:text-primary/80"
              >
                Clear search
              </button>
            )}
          </div>
        ) : showFavoritesOnly ? (
          renderRows(filtered)
        ) : (
          <div className="space-y-4">
            {renderSection("Favorites", favorites)}
            {renderSection("Recent", recent)}
            {renderSection("Other", rest)}
          </div>
        )}
      </div>
    </div>
  );
};
