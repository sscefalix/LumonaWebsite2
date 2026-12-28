import type { CSSProperties, ReactNode } from "react";
import { cx } from "../../utils/cx";
import styles from "./Skeleton.module.css";

type SkeletonProps = {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  radius?: CSSProperties["borderRadius"];
  className?: string;
};

export function Skeleton({ width, height, radius, className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(styles.block, className)}
      style={{ width, height, borderRadius: radius }}
    />
  );
}

type SkeletonGroupProps = {
  children: ReactNode;
  label?: string;
  className?: string;
};

export function SkeletonGroup({
  children,
  label = "Загрузка",
  className,
}: SkeletonGroupProps) {
  return (
    <div
      className={cx(styles.group, className)}
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      {children}
    </div>
  );
}
