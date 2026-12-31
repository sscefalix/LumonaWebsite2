"use client";
import {
  useLayoutEffect,
  useRef,
  type ReactNode,
  type PointerEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "framer-motion";
import { X } from "lucide-react";
import "./Modal.css";

const surfaces = {
  default: "uiPanel",
  copy: "uiPanel uiCopy",
  reward: "lootDialog",
  cart: "shopDialog",
  options: "shopDialog shopOptionsDialog",
  issue: "walletModal issueModal",
  transfer: "walletModal payDialog",
  details: "walletModal transferDetails",
  success: "walletModal paid",
};

type ModalProps = {
  open?: boolean;
  variant?: keyof typeof surfaces;
  label: string;
  locked?: boolean;
  onClose: () => void;
  children: ReactNode;
};

function outside(event: PointerEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const rect = event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX >= rect.right ||
    event.clientY < rect.top ||
    event.clientY >= rect.bottom
  );
}

export function ModalPresence({ children }: { children: ReactNode }) {
  return <AnimatePresence mode="wait">{children}</AnimatePresence>;
}

export function Modal({ open = true, ...props }: ModalProps) {
  return (
    <AnimatePresence propagate>
      {open && <DialogSurface {...props} />}
    </AnimatePresence>
  );
}
function DialogSurface({
  variant = "default",
  label,
  locked = false,
  onClose,
  children,
}: ModalProps) {
  const present = useIsPresent();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDialogElement>(null);
  const pointer = useRef<number | null>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <motion.dialog
      initial={false}
      exit={{
        opacity: 0,
        y: reduce ? 0 : 12,
        scale: reduce ? 1 : 0.97,
        transition: { duration: reduce ? 0 : 0.2, ease: [0.4, 0, 1, 1] },
      }}
      data-exiting={!present}
      inert={!present}
      ref={ref}
      aria-label={label}
      className={"uiModal " + surfaces[variant]}
      data-design={variant}
      onCancel={(e) => {
        e.preventDefault();
        if (present && !locked) onClose();
      }}
      onPointerDown={(e) => {
        pointer.current =
          !locked && e.button === 0 && outside(e) ? e.pointerId : null;
      }}
      onPointerCancel={() => {
        pointer.current = null;
      }}
      onPointerUp={(e) => {
        const startedOutside = pointer.current === e.pointerId;
        pointer.current = null;
        if (present && startedOutside && !locked && outside(e)) onClose();
      }}
    >
      {children}
    </motion.dialog>
  );
}

export function CopyModal({
  label,
  value,
  onClose,
}: {
  label: string;
  value: string;
  onClose: () => void;
}) {
  return (
    <Modal variant="copy" label={label} onClose={onClose}>
      <header>
        <h2>{label}</h2>
        <button aria-label="Закрыть" type="button" onClick={onClose}>
          <X size={18} />
        </button>
      </header>
      <p>Автоматическое копирование недоступно. Скопируй значение вручную.</p>
      <input
        aria-label={label}
        readOnly
        value={value}
        onFocus={(e) => e.target.select()}
        onClick={(e) => e.currentTarget.select()}
      />
    </Modal>
  );
}
