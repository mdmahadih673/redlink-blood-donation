import type { HTMLAttributes, ReactNode } from "react";

type SkeletonProps = HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className = "", ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse motion-reduce:animate-none rounded-md bg-slate-200/80 ${className}`}
      {...props}
    />
  );
}

export function SkeletonRegion({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function SkeletonTable({
  rows = 5,
  columns = 5,
  className = "",
}: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <SkeletonRegion label="Loading table" className={className}>
      <div className="overflow-x-auto">
      <div className={`space-y-3 p-4 sm:p-5 ${columns >= 5 ? "min-w-[760px]" : ""}`}>
        <div
          aria-hidden="true"
          className="grid gap-3 border-b border-slate-100 pb-3"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }, (_, index) => (
            <Skeleton key={`head-${index}`} className="h-3 w-3/4" />
          ))}
        </div>
        {Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            aria-hidden="true"
            className="grid min-h-10 items-center gap-3 border-b border-slate-50 pb-3 last:border-0"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }, (_, column) => (
              <Skeleton
                key={`${row}-${column}`}
                className={`h-3 ${column === 0 ? "w-4/5" : "w-2/3"}`}
              />
            ))}
          </div>
        ))}
      </div>
      </div>
    </SkeletonRegion>
  );
}
