"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";

export default function Error({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <Section className="flex min-h-[60vh] items-center justify-center py-12">
      <Card className="max-w-xl p-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-brand-red text-white shadow-glow">
          <AlertTriangle className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-3xl font-black leading-tight text-brand-ink">
          Something went wrong
        </h1>
        <p className="mt-3 text-sm font-bold leading-7 text-brand-muted">
          Please try again. If the issue continues, contact the restaurant team.
        </p>
        <Button className="mt-6" onClick={reset} type="button">
          <RefreshCw className="h-5 w-5" />
          Try Again
        </Button>
      </Card>
    </Section>
  );
}
