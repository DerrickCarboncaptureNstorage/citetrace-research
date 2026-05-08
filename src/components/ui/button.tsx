import Link from "next/link";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-ink text-white hover:bg-slate-800",
  secondary: "border border-slate-300 bg-white text-ink hover:border-mineral hover:text-mineral",
  subtle: "bg-slate-100 text-slate-800 hover:bg-slate-200"
};

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
};

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return <button className={cn("inline-flex min-h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition", variants[variant], className)} {...props} />;
}

export function ButtonLink({ href, className, variant = "primary", children }: { href: string; className?: string; variant?: keyof typeof variants; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition", variants[variant], className)}>
      {children}
    </Link>
  );
}
