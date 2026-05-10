import { AlertTriangle, Info, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const toneMap = {
  info: {
    shell: "border-cyan-200 bg-cyan-50 text-cyan-950",
    icon: "text-cyan-700",
    Icon: Info
  },
  warning: {
    shell: "border-amber-200 bg-amber-50 text-amber-950",
    icon: "text-amber-700",
    Icon: AlertTriangle
  },
  safety: {
    shell: "border-emerald-200 bg-emerald-50 text-emerald-950",
    icon: "text-emerald-700",
    Icon: ShieldCheck
  }
};

export function Notice({
  title,
  children,
  tone = "info",
  className
}: {
  title: string;
  children: React.ReactNode;
  tone?: keyof typeof toneMap;
  className?: string;
}) {
  const { Icon, shell, icon } = toneMap[tone];

  return (
    <div className={cn("rounded-lg border p-4 shadow-sm", shell, className)}>
      <div className="flex gap-3">
        <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", icon)} />
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <div className="mt-1 text-sm leading-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
