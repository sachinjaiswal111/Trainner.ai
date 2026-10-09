export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl leading-tight font-bold tracking-tight text-ink sm:text-[28px]">{title}</h1>
      {subtitle && <p className="mt-1.5 max-w-2xl text-ink-soft">{subtitle}</p>}
    </div>
  );
}
