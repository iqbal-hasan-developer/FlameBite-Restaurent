import { Flame } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";

export default function Loading() {
  return (
    <Section className="flex min-h-[60vh] items-center justify-center py-12">
      <Card className="flex max-w-md items-center gap-4 p-5">
        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-red text-white shadow-glow">
          <Flame className="h-6 w-6 animate-pulse" />
        </span>
        <div>
          <p className="text-lg font-black leading-snug text-brand-ink">
            Preparing your page
          </p>
          <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
            Fresh content is loading now.
          </p>
        </div>
      </Card>
    </Section>
  );
}
