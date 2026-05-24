type PageHeaderProps = {
  description: string;
  eyebrow: string;
  title: string;
};

export function PageHeader({ description, eyebrow, title }: PageHeaderProps) {
  return (
    <div className="mb-8 max-w-3xl md:mb-10">
      <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
        {eyebrow}
      </p>
      <h1 className="mt-3 text-3xl font-black leading-[1.14] text-brand-ink md:text-5xl md:leading-[1.1]">
        {title}
      </h1>
      <p className="mt-4 text-base leading-7 text-brand-muted md:leading-8">
        {description}
      </p>
    </div>
  );
}
