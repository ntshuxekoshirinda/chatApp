import React from "react";

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* This layout acts as the structural foundation shell. */}
      {/* Individual page segments will inject their respective grids right here. */}
      <main className="flex h-full w-full">{children}</main>
    </div>
  );
}