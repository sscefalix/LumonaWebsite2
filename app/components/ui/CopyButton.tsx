"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { ip } from "../../server";
import { copyText } from "../../utils/clipboard";
import { Button, type ButtonVariant } from "./Button";

const COPY_FEEDBACK_MS = 2500;

export function CopyIP({ variant }: { variant?: ButtonVariant }) {
  return (
    <CopyButton variant={variant} value={ip} confirmation="IP скопирован" />
  );
}

type CopyButtonProps = {
  value: string;
  confirmation: string;
  variant?: ButtonVariant;
};

export function CopyButton({
  value,
  confirmation,
  variant = "secondary",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  async function handleCopy() {
    const succeeded = await copyText(value);
    window.clearTimeout(resetTimer.current);
    setCopied(succeeded);
    if (succeeded) {
      resetTimer.current = window.setTimeout(
        () => setCopied(false),
        COPY_FEEDBACK_MS,
      );
    }
  }

  return (
    <Button
      variant={variant}
      startIcon={
        copied ? (
          <Check size={18} aria-hidden />
        ) : (
          <Copy size={18} aria-hidden />
        )
      }
      title={`Скопировать ${value}`}
      aria-live="polite"
      onClick={handleCopy}
    >
      {copied ? confirmation : value}
    </Button>
  );
}
