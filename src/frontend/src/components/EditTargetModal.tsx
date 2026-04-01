import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { BackendEntryPayment, SaleCategoryTarget } from "../backend.d";
import { useUpdateEntry, useUpdateOwnAchievements } from "../hooks/useQueries";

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

interface Props {
  entry: BackendEntryPayment;
  isAdmin: boolean;
  currentMonth: string;
  onClose: () => void;
}

export default function EditTargetModal({
  entry,
  isAdmin,
  currentMonth,
  onClose,
}: Props) {
  const initValues = () =>
    Object.fromEntries(
      CATEGORIES.map((cat) => {
        const c = getCategory(entry.allCategories, cat);
        return [cat, { target: String(c.target), achieve: String(c.achieve) }];
      }),
    ) as Record<string, { target: string; achieve: string }>;

  const [values, setValues] = useState(initValues);
  const updateEntry = useUpdateEntry();
  const updateOwn = useUpdateOwnAchievements();
  const isPending = updateEntry.isPending || updateOwn.isPending;

  const setField = (cat: string, field: "target" | "achieve", val: string) => {
    setValues((prev) => ({ ...prev, [cat]: { ...prev[cat], [field]: val } }));
  };

  const handleSave = async () => {
    const categoryUpdates: SaleCategoryTarget[] = CATEGORIES.map((cat) => ({
      category: cat,
      target: BigInt(values[cat].target || "0"),
      achieve: BigInt(values[cat].achieve || "0"),
    }));

    try {
      if (isAdmin) {
        await updateEntry.mutateAsync({
          targetMonth: entry.targetMonth,
          allCategories: categoryUpdates,
        });
      } else {
        await updateOwn.mutateAsync({
          monthName: currentMonth,
          categoryUpdates,
        });
      }
      toast.success("Saved successfully!");
      onClose();
    } catch {
      toast.error("Failed to save. Please try again.");
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent data-ocid="edit.dialog" className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Sales Entry</DialogTitle>
        </DialogHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 pr-4 text-xs font-semibold text-muted-foreground">
                  Category
                </th>
                <th className="text-center py-2 px-3 text-xs font-semibold text-muted-foreground">
                  Target
                </th>
                <th className="text-center py-2 px-3 text-xs font-semibold text-muted-foreground">
                  Achieve
                </th>
                <th className="text-center py-2 px-3 text-xs font-semibold text-muted-foreground">
                  Remaining
                </th>
              </tr>
            </thead>
            <tbody>
              {CATEGORIES.map((cat, idx) => {
                const t = BigInt(values[cat].target || "0");
                const a = BigInt(values[cat].achieve || "0");
                const remaining = t - a;
                const isOver = remaining <= 0n;
                return (
                  <tr
                    key={cat}
                    className={`border-b border-border ${idx % 2 === 1 ? "bg-muted/30" : ""}`}
                  >
                    <td className="py-2.5 pr-4 font-medium text-foreground whitespace-nowrap">
                      {cat}
                    </td>
                    <td className="py-2 px-2">
                      <Input
                        data-ocid="edit.input"
                        type="number"
                        min="0"
                        value={values[cat].target}
                        onChange={(e) =>
                          setField(cat, "target", e.target.value)
                        }
                        disabled={!isAdmin}
                        className="h-8 w-28 text-center text-sm"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <Input
                        data-ocid="edit.input"
                        type="number"
                        min="0"
                        value={values[cat].achieve}
                        onChange={(e) =>
                          setField(cat, "achieve", e.target.value)
                        }
                        className="h-8 w-28 text-center text-sm"
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span
                        className={
                          isOver
                            ? "text-success font-semibold"
                            : "text-foreground"
                        }
                      >
                        {Number(remaining).toLocaleString()}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!isAdmin && (
          <p className="text-xs text-muted-foreground">
            Targets are read-only. Only Achieve values can be updated.
          </p>
        )}
        <DialogFooter>
          <Button
            data-ocid="edit.cancel_button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            data-ocid="edit.save_button"
            onClick={handleSave}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
