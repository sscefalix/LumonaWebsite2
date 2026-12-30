import { skinStyle } from "../../utils/skin";
import { cx } from "../../utils/cx";

export function Avatar({
  skin,
  className,
}: {
  skin?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cx("skinHead", className)}
      style={skin ? skinStyle(skin) : undefined}
    />
  );
}
