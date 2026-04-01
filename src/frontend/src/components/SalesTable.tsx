import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Pencil } from "lucide-react";
import { Fragment, useState } from "react";
import type { BackendEntryPayment, SaleCategoryTarget } from "../backend.d";
import EditTargetModal from "./EditTargetModal";

const CATEGORIES = ["Overall Sale", "W/O Coin", "Studded", "Plain", "Plan"];

function getCategory(
  categories: SaleCategoryTarget[],
  name: string,
): SaleCategoryTarget {
  return (
    categories.find((c) => c.category === name) ?? {
      category: name,
      target: 0n,
      achieve: 0n,
    }
  );
}

function fmtNum(n: bigint): string {
  return Number(n).toLocaleString();
}

function Remaining({ target, achieve }: { target: bigint; achieve: bigint }) {
  const remaining = target - achieve;
  const isOver = remaining <= 0n;
  return (
    <span className={isOver ? "text-success font-medium" : "text-foreground"}>
      {fmtNum(remaining)}
    </span>
  );
}

function ProgressPct({ target, achieve }: { target: bigint; achieve: bigint }) {
  if (target === 0n) return <span className="text-muted-foreground">—</span>;
  const pct = Math.round((Number(achieve) / Number(target)) * 100);
  return <span className="text-primary font-semibold">{pct}%</span>;
}

interface Props {
  entries: BackendEntryPayment[];
  usersMap: Record<string, string>;
  isLoading: boolean;
  isAdmin: boolean;
  currentMonth: string;
  currentUserId: string;
}

export default function SalesTable({
  entries,
  usersMap,
  isLoading,
  isAdmin,
  currentMonth,
  currentUserId,
}: Props) {
  const [editEntry, setEditEntry] = useState<BackendEntryPayment | null>(null);

  if (isLoading) {
    return (
      <div data-ocid="sales.loading_state" className="p-6 space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (!entries.length) {
    return (
      <div
        data-ocid="sales.empty_state"
        className="flex flex-col items-center justify-center py-16 text-muted-foreground"
      >
        <BarChartIcon className="h-10 w-10 mb-3 opacity-30" />
        <p className="text-sm font-medium">No targets set for this month.</p>
        {isAdmin && (
          <p className="text-xs mt-1">
            Click "Add Target" to create the first entry.
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table
          data-ocid="sales.table"
          className="w-full text-sm border-collapse"
        >
          <thead>
            <tr className="bg-[oklch(var(--table-header))] border-b border-border">
              <th
                className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground border-r border-border"
                rowSpan={2}
              >
                Salesperson
              </th>
              {CATEGORIES.map((cat) => (
                <th
                  key={cat}
                  className="text-center px-2 py-2.5 text-xs font-semibold text-foreground border-r border-border"
                  colSpan={4}
                >
                  {cat}
                </th>
              ))}
              <th
                className="px-3 py-2.5 text-xs font-semibold text-muted-foreground"
                rowSpan={2}
              />
            </tr>
            <tr className="bg-[oklch(var(--table-header))] border-b border-border">
              {CATEGORIES.map((cat) => (
                <Fragment key={cat}>
                  <th className="text-center px-3 py-2 text-xs font-medium text-muted-foreground border-l border-border">
                    Target
                  </th>
                  <th className="text-center px-3 py-2 text-xs font-medium text-muted-foreground">
                    Achieve
                  </th>
                  <th className="text-center px-3 py-2 text-xs font-medium text-muted-foreground">
                    Remaining
                  </th>
                  <th className="text-center px-3 py-2 text-xs font-medium text-muted-foreground border-r border-border">
                    %
                  </th>
                </Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, idx) => {
              const canEdit =
                isAdmin || entry.targetMonth.userId === currentUserId;
              const isStripe = idx % 2 === 1;
              return (
                <tr
                  key={`${entry.targetMonth.userId}-${entry.targetMonth.month}`}
                  data-ocid={`sales.row.${idx + 1}`}
                  className={`border-b border-border hover:bg-accent/40 transition-colors ${
                    isStripe ? "bg-[oklch(var(--row-stripe))]" : "bg-card"
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-foreground border-r border-border whitespace-nowrap">
                    {usersMap[entry.targetMonth.userId] ??
                      entry.targetMonth.userId}
                  </td>
                  {CATEGORIES.map((cat) => {
                    const c = getCategory(entry.allCategories, cat);
                    return (
                      <Fragment key={cat}>
                        <td className="px-3 py-3 text-center text-foreground border-l border-border whitespace-nowrap">
                          {fmtNum(c.target)}
                        </td>
                        <td className="px-3 py-3 text-center text-foreground whitespace-nowrap">
                          {fmtNum(c.achieve)}
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <Remaining target={c.target} achieve={c.achieve} />
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap border-r border-border">
                          <ProgressPct target={c.target} achieve={c.achieve} />
                        </td>
                      </Fragment>
                    );
                  })}
                  <td className="px-3 py-3">
                    {canEdit && (
                      <Button
                        data-ocid={`sales.edit_button.${idx + 1}`}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setEditEntry(entry)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editEntry && (
        <EditTargetModal
          entry={editEntry}
          isAdmin={isAdmin}
          currentMonth={currentMonth}
          onClose={() => setEditEntry(null)}
        />
      )}
    </>
  );
}

function BarChartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <title>Bar chart</title>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 13.5h4.5v6H3v-6zm6.75-9h4.5v15h-4.5V4.5zm6.75 4.5H21v10.5h-4.5V9z"
      />
    </svg>
  );
}
