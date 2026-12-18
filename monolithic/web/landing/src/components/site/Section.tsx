import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Section({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("py-14 lg:py-20", className)}>
      <div className="wrap">{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="section-title">{title}</h2>
      {description && <p className="mt-4 leading-7 text-muted-foreground">{description}</p>}
    </div>
  );
}

export function CtaBanner({
  title,
  description,
  primary,
  secondary,
}: {
  title: string;
  description: string;
  primary: { label: string; to: string };
  secondary?: { label: string; to: string };
}) {
  return (
    <div className="flex flex-col gap-7 rounded-3xl bg-foreground px-6 py-9 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
      <div className="max-w-xl">
        <h2 className="section-title">{title}</h2>
        <p className="mt-3 leading-7 text-slate-200">{description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <Link className="btn btn-amber" to={primary.to}>{primary.label} <ArrowRight size={18} /></Link>
        {secondary && <Link to={secondary.to} className="font-semibold hover:underline">{secondary.label}</Link>}
      </div>
    </div>
  );
}
