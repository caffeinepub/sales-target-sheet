import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import type { UserProfile } from "../backend.d";
import {
  useEntriesForMonth,
  useEntriesForUserMonth,
  useListAllUsers,
} from "../hooks/useQueries";
import AddTargetModal from "./AddTargetModal";
import Navbar from "./Navbar";
import SalesTable from "./SalesTable";

function toDisplayMonth(ym: string) {
  const [year, month] = ym.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function addMonths(ym: string, delta: number): string {
  const [year, month] = ym.split("-").map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function currentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

interface Props {
  isAdmin: boolean;
  userProfile: UserProfile | null | undefined;
  onLogout: () => void;
}

export default function Dashboard({ isAdmin, userProfile, onLogout }: Props) {
  const [currentMonth, setCurrentMonth] = useState(currentYearMonth);
  const [filterUserId, setFilterUserId] = useState<string>("all");
  const [addModalOpen, setAddModalOpen] = useState(false);

  const { data: allUsers } = useListAllUsers();
  const { data: adminEntries, isLoading: adminLoading } = useEntriesForMonth(
    isAdmin ? currentMonth : "",
  );
  const { data: myEntries, isLoading: myLoading } = useEntriesForUserMonth(
    !isAdmin ? currentMonth : "",
    userProfile?.id ?? "",
  );

  const entries = isAdmin ? (adminEntries ?? []) : (myEntries ?? []);
  const isLoading = isAdmin ? adminLoading : myLoading;

  const filteredEntries =
    isAdmin && filterUserId !== "all"
      ? entries.filter((e) => e.targetMonth.userId === filterUserId)
      : entries;

  const usersMap: Record<string, string> = {};
  for (const u of allUsers ?? []) {
    usersMap[u.id] = u.name;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar userProfile={userProfile} onLogout={onLogout} isAdmin={isAdmin} />

      <main className="flex-1 px-6 py-6 max-w-screen-2xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold text-foreground">
            Sales Target Dashboard
          </h1>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-card border border-border rounded-md px-1">
              <Button
                data-ocid="dashboard.pagination_prev"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setCurrentMonth((m) => addMonths(m, -1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium text-foreground px-2 min-w-[120px] text-center">
                {toDisplayMonth(currentMonth)}
              </span>
              <Button
                data-ocid="dashboard.pagination_next"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            {isAdmin && (
              <Button
                data-ocid="dashboard.open_modal_button"
                onClick={() => setAddModalOpen(true)}
                className="bg-primary text-primary-foreground hover:opacity-90"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Target
              </Button>
            )}
          </div>
        </div>

        <div className="flex gap-5">
          {isAdmin && (
            <aside className="w-52 shrink-0">
              <div className="bg-card border border-border rounded-lg shadow-xs p-4 flex flex-col gap-4">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Filters
                </h3>
                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="filter-user"
                    className="text-xs font-medium text-foreground"
                  >
                    Salesperson
                  </Label>
                  <Select value={filterUserId} onValueChange={setFilterUserId}>
                    <SelectTrigger
                      id="filter-user"
                      data-ocid="dashboard.select"
                      className="h-8 text-sm"
                    >
                      <SelectValue placeholder="All" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      {(allUsers ?? []).map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </aside>
          )}

          <div className="flex-1 min-w-0">
            <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-border">
                <h2 className="text-sm font-semibold text-foreground">
                  {isAdmin ? "Team Sales Performance" : "My Sales Performance"}{" "}
                  —{" "}
                  <span className="text-muted-foreground font-normal">
                    {toDisplayMonth(currentMonth)}
                  </span>
                </h2>
              </div>
              <SalesTable
                entries={filteredEntries}
                usersMap={usersMap}
                isLoading={isLoading}
                isAdmin={isAdmin}
                currentMonth={currentMonth}
                currentUserId={userProfile?.id ?? ""}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center py-4 text-xs text-muted-foreground border-t border-border mt-6">
        © {new Date().getFullYear()}. Built with love using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          caffeine.ai
        </a>
      </footer>

      {isAdmin && (
        <AddTargetModal
          open={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          currentMonth={currentMonth}
          allUsers={allUsers ?? []}
        />
      )}
    </div>
  );
}
