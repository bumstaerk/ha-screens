import type { ReactNode } from "react";
import type { CardStyle } from "./types";

interface Props {
  style?: CardStyle;
  /** Something is on: lights, a switch. Drawn with the accent. */
  on?: boolean;
  unavailable?: boolean;
  /** Makes the whole card a button. */
  onClick?: () => void;
  label?: string;
  className?: string;
  children: ReactNode;
}

/** The box every card draws in; the style and on-state come from the screen's design. */
export function CardFrame({ style = "tinted", on, unavailable, onClick, label, className = "", children }: Props) {
  const cls = `card card--${style} ${on ? "is-on" : ""} ${unavailable ? "is-unavailable" : ""} ${className}`;
  return onClick ? (
    <button type="button" className={cls} onClick={onClick} aria-label={label} aria-pressed={on}>
      {children}
    </button>
  ) : (
    <div className={cls}>{children}</div>
  );
}
