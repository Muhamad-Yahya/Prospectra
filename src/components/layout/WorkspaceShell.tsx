
import type { ReactNode } from "react";
import Sidebar from "@/components/layout/Sidebar";

type WorkspaceShellProps = {
  title: string;
  children: ReactNode;
};

export default function WorkspaceShell({
  title,
  children,
}: WorkspaceShellProps) {
  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span aria-hidden="true">/</span>{" "}
            <strong>{title}</strong>
          </div>

          <div className="topbar-right">
            <div className="connection-state">
              <span
                className="state-dot"
                style={{ background: "#1e6b4b" }}
              />
              Olostep connected
            </div>
          </div>
        </header>

        <div className="workspace">{children}</div>
      </main>
    </div>
  );
}
