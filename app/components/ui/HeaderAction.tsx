import { useId, type ReactNode } from "react";
import { Button } from "./Button";

type Props = {
  label: string;
  href: string;
  message: string;
  secondary?: boolean;
  iconOnly?: boolean;
  children: ReactNode;
};

export function HeaderAction({
  label,
  href,
  message,
  secondary,
  iconOnly = true,
  children,
}: Props) {
  const id = useId();
  const props = {
    iconOnly,
    variant: secondary ? ("secondary" as const) : ("primary" as const),
    title: label,
    "aria-label": label,
    children,
  };
  if (href) return <Button {...props} href={href} />;
  return (
    <>
      <Button {...props} popoverTarget={id} />
      <div id={id} popover="auto" className="actionNotice" role="status">
        {message}
      </div>
    </>
  );
}
