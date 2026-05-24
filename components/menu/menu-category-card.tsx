import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";

type MenuCategoryCardProps = {
  title: string;
};

export function MenuCategoryCard({ title }: MenuCategoryCardProps) {
  return (
    <Card className="group p-5 transition hover:-translate-y-1 hover:shadow-glow">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-yellow text-brand-ink transition group-hover:bg-brand-red group-hover:text-white">
        <ArrowUpRight className="h-5 w-5" />
      </div>
      <h2 className="mt-5 text-xl font-black text-brand-ink">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-brand-muted">
        Placeholder category card ready for menu data.
      </p>
    </Card>
  );
}
