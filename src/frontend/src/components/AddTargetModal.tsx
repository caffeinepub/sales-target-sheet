import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { UserProfile } from "../backend.d";
import { useSaveEntry } from "../hooks/useQueries";

const CATEGORIES = ["Overall Sale", "W/O Coin", "Studded", "Plain", "Plan"];

interface Props {
  open: boolean;
  onClose: () => void;
  currentMonth: string;
  allUsers: UserProfile[];
}

export default function AddTargetModal({
  open,
  onClose,
  currentMonth,
  allUsers,
}: Props) {
  const [selectedUserId, setSelectedUserId] = useState("");
  const [values, setValues] = useState<
    Record<string, { target: string; achieve: string }>
  >(
    Object.fromEntries(
      CATEGORIES.map((cat) => [cat, { target: "", achieve: "0" }]),
    ),
  );
  const saveEntry = useSaveEntry();

  const setField = (cat: string, field: "target" | "achieve", val: string) => {
    setValues((prev) => ({ ...prev, [cat]: { ...prev[cat], [field]: val } }));
  };

  const handleSave = async () => {
    if (!selectedUserId) {
      toast.error("Please select a salesperson.");
      return;
    }
    const categoryUpdates = CATEGORIES.map((cat) => ({
      category: cat,
      target: BigInt(values[cat].target || "0"),
      achieve: BigInt(values[cat].achieve || "0"),
    }));
    try {
      await saveEntry.mutateAsync({
        targetMonth: { month: currentMonth, userId: selectedUserId },
        allCategories: categoryUpdates,
      });
      toast.success("Target added successfully!");
      onClose();
    } catch {
      toast.error("Failed to save. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent data-ocid="add.dialog" className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Target</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Salesperson</Label>
            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
              <SelectTrigger data-ocid="add.select" className="w-60">
                <SelectValue placeholder="Select salesperson..." />
              </SelectTrigger>
              <SelectContent>
                {allUsers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
                </tr>
              </thead>
              <tbody>
                {CATEGORIES.map((cat, idx) => (
                  <tr
                    key={cat}
                    className={`border-b border-border ${idx % 2 === 1 ? "bg-muted/30" : ""}`}
                  >
                    <td className="py-2.5 pr-4 font-medium text-foreground whitespace-nowrap">
                      {cat}
                    </td>
                    <td className="py-2 px-2">
                      <Input
                        data-ocid="add.input"
                        type="number"
                        min="0"
                        value={values[cat].target}
                        onChange={(e) =>
                          setField(cat, "target", e.target.value)
                        }
                        placeholder="0"
                        className="h-8 w-28 text-center text-sm"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <Input
                        data-ocid="add.input"
                        type="number"
                        min="0"
                        value={values[cat].achieve}
                        onChange={(e) =>
                          setField(cat, "achieve", e.target.value)
                        }
                        placeholder="0"
                        className="h-8 w-28 text-center text-sm"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <DialogFooter>
          <Button
            data-ocid="add.cancel_button"
            variant="outline"
            onClick={onClose}
            disabled={saveEntry.isPending}
          >
            Cancel
          </Button>
          <Button
            data-ocid="add.save_button"
            onClick={handleSave}
            disabled={saveEntry.isPending}
          >
            {saveEntry.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Add Target"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
