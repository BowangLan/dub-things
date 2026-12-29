export default function Loading() {
  return (
    <div
      role="status"
      className="page-width grid min-h-[80vh] grid-cols-[var(--sidebar-width)_minmax(0,1fr)] gap-(--catalog-gap) pt-(--catalog-inset) motion-safe:animate-pulse max-lg:block"
    >
      <span className="sr-only">Loading Projects…</span>
      <div className="space-y-5 pt-2 max-lg:hidden">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="h-4 w-4/5 bg-foreground/10" />
        ))}
      </div>
      <div>
        <div className="mb-(--toolbar-gap) h-(--control-height) border bg-card/60" />
        <div className="grid grid-cols-2 gap-3 compact:grid-cols-1 [@media(width>1130px)]:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-48 space-y-4 border bg-card/60 p-4">
              <div className="h-8 w-2/3 bg-foreground/10" />
              <div className="h-3 bg-foreground/10" />
              <div className="h-3 w-4/5 bg-foreground/10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
