"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import { useDeleteCycle } from "../hooks/use-academic";
import type { AcademicCycle } from "../types";

interface DeleteCycleDialogProps {
  cycle: AcademicCycle | null;
  onClose: () => void;
}

export function DeleteCycleDialog({ cycle, onClose }: DeleteCycleDialogProps) {
  const deleteCycle = useDeleteCycle();

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      deleteCycle.reset();
      onClose();
    }
  };

  const handleDelete = () => {
    if (!cycle) return;
    deleteCycle.mutate(cycle.id, {
      onSuccess: () => handleOpenChange(false),
    });
  };

  return (
    <Dialog open={Boolean(cycle)} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-none border-border-default bg-bg-surface sm:max-w-md">
        <DialogHeader className="border-b border-border-default pb-3">
          <DialogTitle className="text-lg font-semibold text-text-primary">
            Delete Academic Cycle
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <ErrorAlert
            error={deleteCycle.error}
            title="Unable to delete academic cycle"
            onDismiss={() => deleteCycle.reset()}
          />

          <p className="text-sm text-text-body">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-text-primary">
              {cycle?.name}
            </span>
            ? Cycles with existing student registrations or groups cannot be
            deleted.
          </p>

          <div className="flex items-center justify-end gap-2 border-t border-border-default pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="h-10 rounded-none border-border-default"
            >
              Cancel
            </Button>
            <LoadingButton
              type="button"
              onClick={handleDelete}
              isLoading={deleteCycle.isPending}
              loadingText="Deleting..."
              className="h-10 bg-[#DC2626] px-4 text-white hover:bg-[#DC2626]/90"
            >
              Delete Cycle
            </LoadingButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
