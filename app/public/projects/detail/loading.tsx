export default function Loading() {
  return (
    <div
      role="status"
      className="mx-auto min-h-[80vh] w-[91%] max-w-[1080px] space-y-6 pt-6 motion-safe:animate-pulse sm:pt-12"
    >
      <span className="sr-only">Loading Project…</span>
      <div className="h-4 w-28 bg-foreground/10" />
      <div className="flex items-center gap-5">
        <div className="size-12 bg-foreground/10 sm:size-20" />
        <div className="h-8 w-1/2 max-w-sm bg-foreground/10" />
      </div>
      <div className="max-w-xl space-y-3">
        <div className="h-4 bg-foreground/10" />
        <div className="h-4 w-4/5 bg-foreground/10" />
      </div>
    </div>
  );
}
