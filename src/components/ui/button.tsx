import Link from "next/link";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-ink text-white shadow-sm hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mineral",
  secondary: "border border-slate-300 bg-white text-ink shadow-sm hover:border-mineral hover:bg-cyan-50/50 hover:text-mineral focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mineral",
  subtle: "bg-slate-100 text-slate-800 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mineral"
};

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
};

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return <button className={cn("inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50", variants[variant], className)} {...props} />;
}

export function ButtonLink({ href, className, variant = "primary", children }: { href: string; className?: string; variant?: keyof typeof variants; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition", variants[variant], className)}>
      {children}
    </Link>
  );
}
