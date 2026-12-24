import { CircleAlert, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { PaneHeader } from "@/components/ui/PaneHeader";
import { PaneMessage } from "@/components/ui/PaneMessage";
import { cn } from "@/lib/utils";

const SKELETON_ROWS = 4;

interface QueryStatus {
  isPending: boolean;
  isLoadingError: boolean;
  refetch: () => unknown;
}

function combineQueries(...queries: QueryStatus[]): QueryStatus {
  return {
    isPending: queries.some((query) => query.isPending),
    isLoadingError: queries.some((query) => query.isLoadingError),
    refetch: () => queries.map((query) => query.refetch()),
  };
}

function ListDetail({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "grid min-h-0 flex-1 grid-cols-[244px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)]",
        "min-[760px]:grid-cols-[280px_minmax(0,1fr)] wide:grid-cols-[348px_minmax(0,1fr)]",
        className,
      )}
      {...props}
    />
  );
}

interface ListPaneProps {
  title: string;
  action?: ReactNode;
  search?: ReactNode;
  query: QueryStatus;
  empty: { icon: LucideIcon; message: string } | null;
  footer?: ReactNode;
  children: ReactNode;
}

function ListPane({ title, action, search, query, empty, footer, children }: ListPaneProps) {
  return (
    <section aria-label={title} className="flex min-h-0 min-w-0 flex-col">
      <PaneHeader title={title}>{action}</PaneHeader>
      {search ? <div className="shrink-0 px-4 pb-1.5 wide:px-5">{search}</div> : null}
      <ListPaneBody query={query} empty={empty}>
        {children}
      </ListPaneBody>
      {footer ? <footer className="shrink-0 px-4 pb-4 pt-3 wide:px-5">{footer}</footer> : null}
    </section>
  );
}

function ListPaneBody({ query, empty, children }: Pick<ListPaneProps, "query" | "empty" | "children">) {
  const { t } = useTranslation("common");

  if (query.isPending) {
    return (
      <div role="status" aria-label={t("loading")} className="grid flex-1 content-start gap-2 px-3 pt-1.5">
        {Array.from({ length: SKELETON_ROWS }, (_, row) => (
          <span key={row} className="h-15 animate-pulse rounded-lg bg-tile motion-reduce:animate-none" />
        ))}
      </div>
    );
  }
  if (query.isLoadingError) {
    return (
      <PaneMessage icon={CircleAlert} message={t("loadFailed")}>
        <Button variant="secondary" size="medium" onClick={() => query.refetch()}>
          {t("retry")}
        </Button>
      </PaneMessage>
    );
  }
  if (empty) return <PaneMessage {...empty} />;

  return (
    <ul className="scrollbar-thin grid min-h-0 flex-1 content-start gap-0.5 overflow-y-auto overscroll-contain px-3 pb-3 pt-1.5">
      {children}
    </ul>
  );
}

interface ListRowProps {
  isSelected: boolean;
  title: ReactNode;
  detail?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  actions?: ReactNode;
  onSelect: () => void;
}

function ListRow({ isSelected, title, detail, leading, trailing, actions, onSelect }: ListRowProps) {
  return (
    <li
      className={cn(
        "flex min-w-0 items-center rounded-lg transition-colors duration-150",
        isSelected ? "bg-fill" : "hover:bg-hover",
      )}
    >
      <button
        type="button"
        aria-current={isSelected ? "true" : undefined}
        onClick={onSelect}
        className="flex min-h-15 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left"
      >
        {leading}
        <span className="min-w-0 flex-1">
          <span className="block font-[550] [overflow-wrap:anywhere]">{title}</span>{" "}
          {detail ? (
            <span className={cn("mt-0.5 block text-xs", isSelected ? "text-text-muted" : "text-text-dim")}>{detail}</span>
          ) : null}
        </span>{" "}
        {trailing}
      </button>
      {actions}
    </li>
  );
}

function DetailPlaceholder() {
  return <div className="bg-surface-raised" />;
}

export { combineQueries, DetailPlaceholder, ListDetail, ListPane, ListRow };
