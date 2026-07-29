import { Logo } from "@/components/shared/logo";
import type { Workspace } from "@/types/workspace";
import { SidebarNav } from "./sidebar-nav";
import { WorkspaceSwitcher } from "./workspace-switcher";

export function Sidebar({
  workspaceSlug,
  workspaces,
}: {
  workspaceSlug: string;
  workspaces: Workspace[];
}) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-background md:flex">
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <Logo size="sm" />
      </div>
      <div className="p-3">
        <WorkspaceSwitcher
          workspaces={workspaces}
          currentWorkspaceSlug={workspaceSlug}
        />
      </div>
      <SidebarNav workspaceSlug={workspaceSlug} />
    </aside>
  );
}
