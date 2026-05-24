"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";

export default function AdminError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <Section className="py-10">
      <Card className="mx-auto max-w-xl p-6 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-brand-red" />
        <h1 className="mt-4 text-3xl font-black leading-tight text-brand-ink">
          Admin page could not load
        </h1>
        <p className="mt-3 text-sm font-bold leading-7 text-brand-muted">
          Please retry. Technical details are hidden for security.
        </p>
        <Button className="mt-6" onClick={reset} type="button">
          <RefreshCw className="h-5 w-5" />
          Retry
        </Button>
      </Card>
    </Section>
  );
}
