"use client";

import { connectionDB } from "@/lib/storage/connection-db";
import { useConnection } from "@/lib/providers/connection-provider";
import { apiClient } from "@/lib/config/api.config";
import { ENDPOINTS } from "@/lib/constants";
import { generateId } from "@/lib/utils/generate-id.util";
import type { SavedConnection } from "@compooss/types";
import { ThemeSwitcher } from "@/lib/components/common/theme-switcher.component";
import { Leaf } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ConnectionForm } from "./connection-form.component";
import type { TConnectionForm } from "@/lib/schemas/connection.schema";
import { ConnectionList } from "./connection-list.component";

export const ConnectionPage: React.FC = () => {
  const router = useRouter();
  const { connect, disconnect, testConnection, isConnecting } = useConnection();
  const [connections, setConnections] = useState<SavedConnection[]>([]);
  const [editingConnection, setEditingConnection] =
    useState<SavedConnection | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadConnections = useCallback(async () => {
    const all = await connectionDB.getAll();
    setConnections(all);
  }, []);

  useEffect(() => {
    loadConnections();
  }, [loadConnections]);

  const handleFormSubmit = async (data: TConnectionForm) => {
    setSubmitError(null);

    const id = editingConnection?.id ?? generateId();
    const now = new Date().toISOString();

    const saved: SavedConnection = {
      id,
      name: data.connectionName,
      uri: data.connectionString,
      color: data.color,
      label: data.label,
      isFavorite: data.isFavorite,
      readOnly: data.readOnly ?? false,
      isPinned: editingConnection?.isPinned ?? false,
      authType: data.authType,
      authConfig: data.authConfig,
      tlsConfig: data.tlsConfig,
      advancedConfig: data.advancedConfig,
      createdAt: editingConnection?.createdAt ?? now,
      lastUsedAt: now,
    };

    let status;
    try {
      status = await connect(saved);
    } catch (err) {
      const apiErr = err as { payload?: { message?: string } };
      const msg = apiErr?.payload?.message ?? (err instanceof Error ? err.message : "Connection failed");
      setSubmitError(msg);
      return;
    }

    if (status?.resolvedUri) {
      saved.uri = status.resolvedUri;
      toast.info(
        `Docker detected — saved connection using \`${new URL(status.resolvedUri).hostname}\` instead of \`localhost\``,
      );
    }

    try {
      await apiClient.get(ENDPOINTS.databases.root);
    } catch {
      await disconnect();
      toast.error("Unable to reach the database. Please check your connection string.");
      return;
    }

    await connectionDB.save(saved);
    toast.success(`Connected to ${saved.name}`);
    router.push("/");
  };

  const handleTest = async (uri: string) => {
    try {
      return await testConnection(uri);
    } catch {
      return { ok: false, message: "Test failed" };
    }
  };

  const handleConnect = async (connection: SavedConnection) => {
    setConnectingId(connection.id);
    try {
      await connect(connection);
      toast.success(`Connected to ${connection.name}`);
      router.push("/");
    } catch (err) {
      const apiErr = err as { payload?: { message?: string } };
      const msg = apiErr?.payload?.message ?? (err instanceof Error ? err.message : "Connection failed");
      toast.error(msg);
    } finally {
      setConnectingId(null);
    }
  };

  const handleEdit = (connection: SavedConnection) => {
    setEditingConnection(connection);
    setSubmitError(null);
  };

  const handleDelete = async (id: string) => {
    const removed = connections.find((c) => c.id === id);
    await connectionDB.delete(id);
    if (editingConnection?.id === id) setEditingConnection(null);
    await loadConnections();
    if (!removed) return;
    toast.success(`Removed ${removed.name}`, {
      action: {
        label: "Undo",
        onClick: async () => {
          await connectionDB.save(removed);
          await loadConnections();
        },
      },
    });
  };

  const handleToggleFavorite = async (id: string) => {
    const conn = connections.find((c) => c.id === id);
    if (!conn) return;
    await connectionDB.update(id, { isFavorite: !conn.isFavorite });
    await loadConnections();
  };

  const handleCancelEdit = () => {
    setEditingConnection(null);
    setSubmitError(null);
  };

  const formDefaults: Partial<TConnectionForm> | undefined = editingConnection
    ? {
        connectionString: editingConnection.uri,
        connectionName: editingConnection.name,
        isFavorite: editingConnection.isFavorite,
        readOnly: editingConnection.readOnly ?? false,
        color: editingConnection.color,
        label: editingConnection.label,
        authType: editingConnection.authType,
        authConfig: editingConnection.authConfig,
        tlsConfig: editingConnection.tlsConfig,
        advancedConfig: editingConnection.advancedConfig,
      }
    : undefined;

  const hasConnections = connections.length > 0;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-border bg-topbar px-3">
        <div className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-primary" />
          <span className="text-sm font-semibold tracking-tight text-foreground">
            Compooss
          </span>
        </div>
        <ThemeSwitcher />
      </header>

      {/* Side by side on wide windows; stacked, with the page scrolling, below lg. */}
      <div className="flex flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <main className="flex flex-1 lg:overflow-y-auto">
          {/* Auto margins rather than items-center, so a form taller than the window scrolls instead of clipping its top */}
          <div className="m-auto w-full max-w-xl px-6 py-10">
            <div className="mb-6">
              <h1 className="text-2xl font-medium text-foreground">
                {editingConnection ? "Edit connection" : "New connection"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {editingConnection ? (
                  <>
                    Changes to{" "}
                    <span className="text-foreground">
                      {editingConnection.name}
                    </span>{" "}
                    are saved when it connects
                  </>
                ) : (
                  "Connect to a MongoDB deployment. It's saved once it connects."
                )}
              </p>
            </div>

            <ConnectionForm
              key={editingConnection?.id ?? "new"}
              defaultValues={formDefaults}
              onSubmit={handleFormSubmit}
              onTest={handleTest}
              onCancel={editingConnection ? handleCancelEdit : undefined}
              isConnecting={isConnecting}
              editMode={!!editingConnection}
              submitError={submitError}
            />
          </div>
        </main>

        {hasConnections && (
          <aside
            aria-label="Saved connections"
            className="flex shrink-0 flex-col border-t border-border bg-sidebar lg:w-[360px] lg:border-l lg:border-t-0"
          >
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-border px-4">
              <h2 className="text-[13px] font-medium text-foreground">
                Saved connections
              </h2>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {connections.length}
              </span>
            </div>
            <div className="min-h-0 flex-1">
              <ConnectionList
                connections={connections}
                onConnect={handleConnect}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onToggleFavorite={handleToggleFavorite}
                connectingId={connectingId}
                editingId={editingConnection?.id}
              />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
