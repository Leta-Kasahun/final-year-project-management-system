import { notify } from "@/shared/utils";
import { titleService } from "../services";
import type {
  ProjectTitleStatus,
  TitleRoundItem,
  TitleRoundStatus,
} from "../types";

export interface StatusBadgeMeta {
  readonly label: string;
  readonly className: string;
}

export const ROUND_STATUS_META: Record<
  TitleRoundStatus | "NOT_STARTED",
  StatusBadgeMeta
> = {
  NOT_STARTED: {
    label: "Not Started",
    className: "border-border-default bg-bg-main text-text-secondary",
  },
  DRAFT: {
    label: "Draft",
    className: "border-border-default bg-bg-main text-text-body",
  },
  SUBMITTED: {
    label: "Submitted",
    className: "border-brand-primary bg-brand-active text-brand-hover",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    className: "border-accent bg-secondary text-accent",
  },
  APPROVED_TITLE_SELECTED: {
    label: "Title Approved",
    className: "border-success bg-success/10 text-text-success",
  },
  ALL_REJECTED: {
    label: "All Rejected",
    className: "border-destructive bg-destructive/10 text-text-error",
  },
};

export const TITLE_STATUS_META: Record<ProjectTitleStatus, StatusBadgeMeta> = {
  PENDING: {
    label: "Pending",
    className: "border-border-default bg-bg-main text-text-body",
  },
  APPROVED: {
    label: "Approved",
    className: "border-success bg-success/10 text-text-success",
  },
  REJECTED: {
    label: "Rejected",
    className: "border-destructive bg-destructive/10 text-text-error",
  },
};

export interface DraftSlotFormState {
  slotIndex: 1 | 2 | 3;
  id: string | null;
  title: string;
  description: string;
  fileName: string | null;
  fileSizeBytes: number | null;
  hasFile: boolean;
}

export function buildDraftSlotsFromRound(
  round: TitleRoundItem | null,
): DraftSlotFormState[] {
  return ([1, 2, 3] as const).map((slotIndex) => {
    const existing = round?.titles.find((t) => t.slotIndex === slotIndex);
    return {
      slotIndex,
      id: existing?.id ?? null,
      title: existing?.title ?? "",
      description: existing?.description ?? "",
      fileName: existing?.fileName ?? null,
      fileSizeBytes: existing?.fileSizeBytes ?? null,
      hasFile: existing?.hasFile ?? false,
    };
  });
}

export function formatPdfSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function openOrDownloadTitlePdf(
  titleId: string,
  fileName: string | null,
  download: boolean,
): Promise<void> {
  try {
    const blob = await titleService.fetchTitlePdfBlob(titleId, download);
    const objectUrl = URL.createObjectURL(blob);
    if (download) {
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName ?? "project-title.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      return;
    }
    window.open(objectUrl, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  } catch (err) {
    notify.error(err);
  }
}
