"use client";
import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { LoaderCircle } from "lucide-react";
import { cx } from "../../utils/cx";
import { useButtonMotion } from "./useButtonMotion";
import "./Button.css";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  fullWidth?: boolean;
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
} & ({ iconOnly: boolean; "aria-label": string } | { iconOnly?: false }) &
  (
    | ({ href: string } & ComponentPropsWithoutRef<"a">)
    | ComponentPropsWithoutRef<"button">
  );

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    typeof (value as PromiseLike<unknown>).then === "function"
  );
}

export function Button({
  variant = "primary",
  size = "md",
  startIcon,
  endIcon,
  iconOnly,
  fullWidth,
  disabled,
  loading,
  loadingText,
  children,
  className,
  ...props
}: ButtonProps) {
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const busy = Boolean(loading || pending);
  const blocked = Boolean(
    disabled ||
    busy ||
    props["aria-disabled"] === true ||
    props["aria-disabled"] === "true",
  );
  const contentRef = useButtonMotion();

  const replaceLabel =
    busy && loadingText && !iconOnly ? loadingText : undefined;
  const attrs = {
    className: cx(
      "btn",
      variant === "secondary" && "ghost",
      iconOnly && "iconAction",
      className,
    ),
    "data-variant": variant,
    "data-size": size,
    "data-full": fullWidth || undefined,
    "aria-busy": busy || undefined,
    "aria-disabled": blocked || undefined,
  };

  function handleClick<T extends HTMLElement>(
    event: MouseEvent<T>,
    action?: (event: MouseEvent<T>) => unknown,
  ) {
    if (blocked || lock.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const result = action?.(event);
    if (!isPromiseLike(result)) return;

    lock.current = true;
    setPending(true);
    return Promise.resolve(result).finally(() => {
      lock.current = false;
      setPending(false);
    });
  }

  const content = (
    <>
      <span
        ref={contentRef}
        className="btnContent"
        data-concealed={(busy && !replaceLabel) || undefined}
      >
        {replaceLabel ? (
          <>
            <LoaderCircle className="btnSpinner" size={18} aria-hidden />
            {replaceLabel}
          </>
        ) : (
          <>
            {startIcon}
            {children}
            {endIcon}
          </>
        )}
      </span>
      {busy && !replaceLabel && (
        <LoaderCircle className="btnSpinner" size={19} aria-hidden />
      )}
    </>
  );

  if ("href" in props) {
    return (
      <a
        {...props}
        {...attrs}
        href={blocked ? undefined : props.href}
        role={blocked ? "link" : props.role}
        tabIndex={blocked ? -1 : props.tabIndex}
        onClick={(event) => handleClick(event, props.onClick)}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      {...props}
      {...attrs}
      disabled={blocked}
      onClick={(event) => handleClick(event, props.onClick)}
    >
      {content}
    </button>
  );
}
