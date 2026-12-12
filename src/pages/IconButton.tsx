import type { ButtonHTMLAttributes } from "react";
import { SvgIcon } from "../map/SvgIcon";

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "title"> {
  /** SVG-Text aus lucide-static. */
  icon: string;
  /** Bezeichnung: steht im Tooltip und ist der zugängliche Name. */
  label: string;
  /** Optionale Erläuterung, im Tooltip hinter der Bezeichnung. */
  hint?: string;
}

/** Knopf, der nur ein Symbol zeigt; die Bezeichnung steht im Tooltip. */
export function IconButton({ icon, label, hint, className = "", ...rest }: Props) {
  return (
    <button
      {...rest}
      className={`icon-only ${className}`}
      title={hint ? `${label}: ${hint}` : label}
      aria-label={label}
    >
      <SvgIcon svg={icon} />
    </button>
  );
}
