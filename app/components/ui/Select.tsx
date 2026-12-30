"use client";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import { Check, ChevronDown } from "lucide-react";
import "./Select.css";

type Option<T extends string> = {
  value: T;
  label: string;
  content?: ReactNode;
};
type SelectProps<T extends string> = {
  label: string;
  value?: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  placeholder?: string;
  variant?: "field" | "compact" | "pill";
  icon?: ReactNode;
};

export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
  placeholder = "Выбрать",
  variant = "field",
  icon,
}: SelectProps<T>) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [cursor, move] = useState(0);
  const index = options.findIndex((o) => o.value === value);
  const selected = options[index];
  const blocked = disabled || !options.length;
  function show() {
    move(Math.max(0, index));
    setOpen(true);
  }
  function choose(i: number) {
    const item = options[i];
    if (item) onChange(item.value);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    const button = trigger.current!,
      list = menu.current!;
    if (!open || blocked) {
      list.hidePopover();
      return;
    }
    function position() {
      const rect = button.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom - 14,
        above = rect.top - 14;
      const up = below < Math.min(300, list.scrollHeight + 2) && above > below;
      list.dataset.up = String(up);
      Object.assign(list.style, {
        left: rect.left + "px",
        width: rect.width + "px",
        maxHeight: Math.max(0, Math.min(300, up ? above : below)) + "px",
        top: up ? "auto" : rect.bottom + 6 + "px",
        bottom: up ? window.innerHeight - rect.top + 6 + "px" : "auto",
      });
    }
    list.showPopover();
    position();
    const observer = new ResizeObserver(position);
    observer.observe(button);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [open, blocked, options.length]);
  useEffect(() => {
    if (!open) return;
    function dismiss(e: Event) {
      if (
        !menu.current?.contains(e.target as Node) &&
        !trigger.current?.contains(e.target as Node)
      )
        setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("focusin", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("focusin", dismiss, true);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    const list = menu.current!,
      item = list.children[cursor] as HTMLElement | undefined;
    if (!item) return;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    else if (
      item.offsetTop + item.offsetHeight >
      list.scrollTop + list.clientHeight
    )
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight;
  }, [cursor, open]);
  function key(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Tab") {
      setOpen(false);
      return;
    }
    if (!open && e.key === "Escape") return;
    switch (e.key) {
      case "Escape":
        setOpen(false);
        break;
      case " ":
      case "Enter":
        if (open) choose(cursor);
        else show();
        break;
      case "ArrowUp":
      case "ArrowDown":
        if (!open) show();
        else
          move(
            (i) =>
              (i + (e.key === "ArrowUp" ? -1 : 1) + options.length) %
              options.length,
          );
        break;
      case "Home":
      case "End":
        setOpen(true);
        move(e.key === "Home" ? 0 : options.length - 1);
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
  }
  return (
    <div className="uiSelect" data-variant={variant}>
      <span hidden={variant !== "field"} id={id + "Label"}>
        {label}
      </span>
      <button
        ref={trigger}
        role="combobox"
        aria-labelledby={id + "Label"}
        aria-expanded={open}
        aria-controls={id}
        aria-haspopup="listbox"
        aria-activedescendant={open ? id + "-" + cursor : undefined}
        type="button"
        disabled={blocked}
        className="uiSelectTrigger"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={key}
      >
        <span className="uiSelectValue" key={value}>
          {icon}
          {selected?.content ?? selected?.label ?? placeholder}
        </span>
        <ChevronDown size={17} aria-hidden />
      </button>
      <div
        popover="manual"
        ref={menu}
        className="uiSelectList"
        role="listbox"
        id={id}
        aria-labelledby={id + "Label"}
      >
        {options.map((o, i) => (
          <div
            key={o.value}
            id={id + "-" + i}
            role="option"
            aria-selected={value === o.value}
            aria-label={o.label}
            className="uiSelectItem"
            data-current={i === cursor}
            onPointerMove={(e) => {
              if (e.pointerType === "mouse") move(i);
            }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(i)}
          >
            <span className="uiSelectValue">{o.content ?? o.label}</span>
            {value === o.value && <Check size={16} aria-hidden />}
          </div>
        ))}
      </div>
    </div>
  );
}
