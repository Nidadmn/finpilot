"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/i18n-provider";
import { Brand } from "./brand";
import { DemoPanel } from "./demo-panel";
import { SidebarNav } from "./sidebar-nav";

/** Below the lg breakpoint the sidebar becomes a drawer (native <dialog>). */
export function MobileNav() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.shell.openMenu}
        className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 lg:hidden"
      >
        <Menu aria-hidden className="size-5" />
      </button>
      <dialog
        ref={ref}
        aria-label={t.shell.mainNav}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-black/40"
      >
        <div className="flex h-full flex-col px-4 py-4">
          <div className="mb-6 flex items-center justify-between">
            <Brand />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.shell.closeMenu}
              className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-surface-2"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          {open && <SidebarNav onNavigate={() => setOpen(false)} />}
          <div className="mt-auto">
            <DemoPanel />
          </div>
        </div>
      </dialog>
    </>
  );
}
