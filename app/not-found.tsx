import { Home, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";

export default function NotFound() {
  return (
    <Section className="flex min-h-[60vh] items-center justify-center py-12">
      <Card className="max-w-2xl overflow-hidden text-center">
        <div className="bg-gradient-to-br from-brand-ink to-brand-charcoal p-8 text-white">
          <p className="text-sm font-black uppercase leading-relaxed text-brand-yellow">
            404
          </p>
          <h1 className="mt-2 text-4xl font-black leading-tight">
            This page is not on the menu
          </h1>
          <p className="mt-3 text-sm font-bold leading-7 text-white/70">
            The link may be old, or the page may have moved.
          </p>
        </div>
        <div className="flex flex-col gap-3 p-6 sm:flex-row sm:justify-center">
          <Button href="/">
            <Home className="h-5 w-5" />
            Back Home
          </Button>
          <Button href="/menu" variant="secondary">
            <Utensils className="h-5 w-5" />
            View Menu
          </Button>
        </div>
      </Card>
    </Section>
  );
}
