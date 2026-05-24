import { ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";

export default function AdminLoading() {
  return (
    <Section className="py-10">
      <Card className="mx-auto flex max-w-lg items-center gap-4 p-5">
        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-ink text-brand-yellow">
          <ShieldCheck className="h-6 w-6 animate-pulse" />
        </span>
        <div>
          <p className="text-lg font-black leading-snug text-brand-ink">
            Loading admin dashboard
          </p>
          <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
            Checking the latest restaurant data.
          </p>
        </div>
      </Card>
    </Section>
  );
}
