export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mb-8">
      <div>
        <h1 className="text-3xl leading-tight font-black tracking-tight md:text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-tile-soft">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
