"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DatePicker,
  ErrorAlert,
  FormField,
  LoadingButton,
  SideDrawer,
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
    <SideDrawer
      open={open}
      onClose={() => handleOpenChange(false)}
      size="md"
      dismissible={!activeMutation.isPending}
      title={isEditing ? "Edit Academic Cycle" : "New Academic Cycle"}
      subtitle={
        isEditing
          ? `Update dates and details for ${cycle?.name ?? "this cycle"}.`
          : "Define the cycle name and active academic date window."
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={activeMutation.isPending}
            onClick={() => handleOpenChange(false)}
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
          >
            Cancel
          </Button>
          <LoadingButton
            type="submit"
            form="academic-cycle-form"
            isLoading={activeMutation.isPending}
            loadingText={isEditing ? "Saving..." : "Creating..."}
            className="h-9 cursor-pointer rounded-none bg-brand-primary px-4 text-white hover:bg-brand-hover"
          >
            {isEditing ? "Save Changes" : "Create Cycle"}
          </LoadingButton>
        </div>
      }
    >
      <form
        id="academic-cycle-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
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
      </form>
    </SideDrawer>
  );
}
