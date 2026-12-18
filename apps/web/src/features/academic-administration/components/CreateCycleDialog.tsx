"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  DatePicker,
  ErrorAlert,
  FormField,
  LoadingButton,
} from "@/shared/components";
import { extractZodFieldErrors, formatIsoDate } from "@/shared/utils";
import { useCreateCycle, useUpdateCycle } from "../hooks/use-academic";
import { createCycleFormSchema } from "../schemas";
import type { AcademicCycle } from "../types";
import { getNextIsoDate } from "../utils/academic-cycles.util";

interface CreateCycleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cycle?: AcademicCycle | null;
  onCreated?: () => void;
}

function toInputDate(value?: string): string {
  if (!value) return "";
  const match = /^\d{4}-\d{2}-\d{2}/.exec(value.trim());
  return match ? match[0] : formatIsoDate(value);
}

export function CreateCycleDialog({
  open,
  onOpenChange,
  cycle,
  onCreated,
}: CreateCycleDialogProps) {
  const isEditing = Boolean(cycle);
  const createCycle = useCreateCycle();
  const updateCycle = useUpdateCycle();
  const activeMutation = isEditing ? updateCycle : createCycle;

  const [name, setName] = useState(() => cycle?.name ?? "");
  const [startDate, setStartDate] = useState(() =>
    toInputDate(cycle?.startDate),
  );
  const [endDate, setEndDate] = useState(() => toInputDate(cycle?.endDate));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setName(cycle?.name ?? "");
    setStartDate(toInputDate(cycle?.startDate));
    setEndDate(toInputDate(cycle?.endDate));
    setFieldErrors({});
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
      createCycle.reset();
      updateCycle.reset();
    }
    onOpenChange(nextOpen);
  };

  const clearFieldError = (field: string) => {
    if (!fieldErrors[field]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = createCycleFormSchema.safeParse({
      name,
      startDate,
      endDate,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    if (cycle) {
      updateCycle.mutate(
        { id: cycle.id, payload: parsed.data },
        {
          onSuccess: () => {
            handleOpenChange(false);
          },
        },
      );
      return;
    }

    createCycle.mutate(parsed.data, {
      onSuccess: () => {
        onCreated?.();
        handleOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-none border-border-default bg-bg-surface sm:max-w-2xl">
        <DialogHeader className="border-b border-border-default pb-3">
          <DialogTitle className="text-lg font-semibold text-text-primary">
            {isEditing ? "Edit Academic Cycle" : "New Academic Cycle"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
          <ErrorAlert
            error={activeMutation.error}
            title={
              isEditing
                ? "Unable to update academic cycle"
                : "Unable to create academic cycle"
            }
            onDismiss={() => activeMutation.reset()}
          />

          <FormField
            label="Cycle name"
            htmlFor="cycle-name"
            required
            error={fieldErrors.name}
          >
            <Input
              id="cycle-name"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError("name");
              }}
              placeholder="e.g. 2026/2027"
              className="h-10 w-full rounded-none border-border-default"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Start date"
              htmlFor="cycle-start-date"
              required
              error={fieldErrors.startDate}
            >
              <DatePicker
                id="cycle-start-date"
                value={startDate}
                onChange={(nextDate) => {
                  setStartDate(nextDate);
                  clearFieldError("startDate");
                  if (endDate && nextDate && endDate <= nextDate) {
                    setEndDate("");
                  }
                }}
                placeholder="Select start"
              />
            </FormField>

            <FormField
              label="End date"
              htmlFor="cycle-end-date"
              required
              error={fieldErrors.endDate}
            >
              <DatePicker
                id="cycle-end-date"
                minDate={startDate ? getNextIsoDate(startDate) : undefined}
                value={endDate}
                onChange={(nextDate) => {
                  setEndDate(nextDate);
                  clearFieldError("endDate");
                }}
                placeholder="Select end"
              />
            </FormField>
          </div>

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
              type="submit"
              isLoading={activeMutation.isPending}
              loadingText={isEditing ? "Saving..." : "Creating..."}
              className="h-10 bg-brand-primary px-4 text-white hover:bg-brand-hover"
            >
              {isEditing ? "Save Changes" : "Create Cycle"}
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
