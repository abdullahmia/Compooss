"use client";

import { cn, Tabs, type TabItem } from "@compooss/ui";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { GeneralOptions } from "./general-options.component";

type Props = {
  uri: string;
  onUriChange: (uri: string) => void;
};

const OPTION_TABS: TabItem[] = [{ id: "general", label: "General" }];

export const AdvancedConnectionOptions: React.FC<Props> = ({
  uri,
  onUriChange,
}) => {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("general");

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-primary transition-colors"
      >
        <ChevronRight
          className={cn(
            "h-3.5 w-3.5 shrink-0 transition-transform duration-150",
            open && "rotate-90",
          )}
        />
        Advanced Connection Options
      </button>

      {open && (
        <div className="mt-3 animate-reveal">
          <Tabs
            items={OPTION_TABS}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            className="bg-transparent"
          />
          <div className="pt-4">
            {activeTab === "general" && (
              <GeneralOptions uri={uri} onUriChange={onUriChange} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
