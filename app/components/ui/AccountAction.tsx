"use client";
import { UserRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMenu } from "./AccountMenu";
import { sections } from "../../account/profile";
import { Button } from "./Button";
import { skinStyle } from "../../utils/skin";

export function AccountAction({ skin }: { skin?: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const head = useRef<HTMLAnchorElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();

  function toggle(value: boolean) {
    clearTimeout(timer.current);
    setOpen(value);
  }

  useEffect(() => {
    toggle(false);
    return () => clearTimeout(timer.current);
  }, [path]);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (head.current?.parentElement?.contains(document.activeElement)) {
        head.current.focus();
      }
      toggle(false);
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, []);

  if (!skin) {
    return (
      <Button
        iconOnly
        href="/login"
        aria-label="Личный кабинет"
        title="Личный кабинет"
      >
        <UserRound size={20} strokeWidth={2.4} />
      </Button>
    );
  }

  return (
    <div
      className="accountShortcut"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") toggle(true);
      }}
      onPointerLeave={(event) => {
        if (
          event.pointerType === "mouse" &&
          !event.currentTarget.contains(document.activeElement)
        ) {
          timer.current = setTimeout(() => toggle(false), 180);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) toggle(false);
      }}
    >
      <Link
        ref={head}
        className="skinHead"
        style={skinStyle(skin)}
        aria-label="Личный кабинет"
        aria-expanded={open}
        aria-controls={id}
        href={sections.overview.href}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) toggle(true);
        }}
        onClick={() => toggle(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            toggle(true);
            requestAnimationFrame(() =>
              document.getElementById(id)?.querySelector("a")?.focus(),
            );
          }
        }}
      />
      <div
        id={id}
        className="accountDropdown"
        inert={!open}
        aria-hidden={!open}
      >
        <AccountMenu onSelect={() => toggle(false)} />
      </div>
    </div>
  );
}
