import Link from "next/link";
import { TIENDA } from "@/lib/tienda";

/** Logo: una montaña con un grano de café en la cumbre. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M2 27 12.5 11l5 7.2L21 13l9 14Z" fill="currentColor" />
      <ellipse
        cx="21"
        cy="7"
        rx="3.4"
        ry="4.6"
        transform="rotate(32 21 7)"
        fill="var(--cereza)"
      />
      <path
        d="M19.4 4.6c1.6 1.4 1.8 3.4 3.2 4.8"
        stroke="var(--background)"
        strokeWidth="1.1"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function Marca({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center gap-2 rounded-lg text-primary"
    >
      <Logo className="size-8" />
      <span className="font-heading text-xl font-bold tracking-tight text-foreground">
        {TIENDA.nombre}
      </span>
    </Link>
  );
}
