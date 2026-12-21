"use client";

import { useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Check, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { ROLE_LABELS } from "@/constants";
import { ErrorAlert, FormSkeleton } from "@/shared/components";
import { formatDateTime } from "@/shared/utils/date.util";
import { useAuditLogDetail } from "../hooks/useAuditLogs";
import type { AuditLogItem } from "../types/audit.types";
import {
  formatActorInitials,
  formatAuditAction,
  formatEntityTypeLabel,
  getAuditActionTone,
  parseUserAgentSummary,
} from "../utils/audit-format";

interface AuditLogBottomSheetProps {
  readonly log: AuditLogItem | null;
  readonly onClose: () => void;
}

const BADGE_CLASSES = {
  danger: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
  info: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  neutral: "border-[#E2E8F0] bg-[#F2F2F2] text-[#334155]",
} as const;

export function AuditLogBottomSheet({
  log,
  onClose,
}: AuditLogBottomSheetProps) {
  const [copiedId, setCopiedId] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);
  const detailQuery = useAuditLogDetail(log?.id ?? null, Boolean(log));
  const item = detailQuery.data?.data ?? log;

  const handleCopyEntityId = async () => {
    if (!item?.entityId || typeof navigator === "undefined") return;
    await navigator.clipboard.writeText(item.entityId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const metadataEntries =
    item?.metadata && typeof item.metadata === "object"
      ? Object.entries(item.metadata)
      : [];

  const tone = item ? getAuditActionTone(item.action) : "neutral";

  return (
    <Dialog open={Boolean(log)} onOpenChange={(next) => !next && onClose()}>
      <DialogPortal>
        <DialogOverlay className="bg-[#0F172A]/30" />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[82vh] w-full max-w-4xl flex-col border-x border-t border-[#E2E8F0] bg-white text-sm text-[#0F172A] shadow-2xl outline-none duration-200 data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-bottom"
        >
          <div className="shrink-0 border-b border-[#E2E8F0] px-4 py-3.5 sm:px-6">
            <div className="mx-auto mb-2.5 h-1 w-10 bg-[#E2E8F0]" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`border px-2 py-0.5 text-xs font-medium ${BADGE_CLASSES[tone]}`}
                  >
                    {item ? formatAuditAction(item.action) : "Audit Event"}
                  </span>
                  {item ? (
                    <span className="text-xs text-[#64748B]">
                      {formatDateTime(item.createdAt)}
                    </span>
                  ) : null}
                </div>
                <DialogTitle className="text-base font-semibold text-[#0F172A]">
                  {item
                    ? `${formatEntityTypeLabel(item.entityType)} Activity`
                    : "Audit Entry"}
                </DialogTitle>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onClose}
                aria-label="Close audit detail drawer"
                className="text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {detailQuery.isError ? (
              <ErrorAlert
                error={detailQuery.error}
                title="Unable to refresh audit details"
              />
            ) : null}

            {!item ? (
              <FormSkeleton fields={3} />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <section className="space-y-3 border border-[#E2E8F0] bg-[#F2F2F2]/40 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Actor & Session
                    </h3>
                    <div className="flex items-center gap-3">
                      <span
                        data-circular="true"
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#3A5578] text-xs font-semibold text-white"
                      >
                        {formatActorInitials(item.actor)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0F172A]">
                          {item.actor
                            ? `${item.actor.firstName} ${item.actor.lastName}`
                            : "System Process"}
                        </p>
                        <p className="truncate text-xs text-[#64748B]">
                          {item.actor
                            ? `@${item.actor.username} · ${ROLE_LABELS[item.actor.role]}`
                            : "Automated background execution"}
                        </p>
                      </div>
                    </div>
                    <dl className="grid grid-cols-1 gap-2 border-t border-[#E2E8F0] pt-3 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-[#64748B]">IP Address</dt>
                        <dd className="font-mono text-[#0F172A]">
                          {item.ipAddress ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B]">Client</dt>
                        <dd className="text-[#0F172A]">
                          {parseUserAgentSummary(item.userAgent)}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section className="space-y-3 border border-[#E2E8F0] bg-[#F2F2F2]/40 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Target Resource
                    </h3>
                    <dl className="space-y-2.5 text-xs">
                      <div>
                        <dt className="text-[#64748B]">Module / Entity</dt>
                        <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
                          {formatEntityTypeLabel(item.entityType)} (
                          <span className="font-mono text-xs text-[#64748B]">
                            {item.entityType}
                          </span>
                          )
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B]">Target ID</dt>
                        <dd className="mt-0.5 flex items-center gap-2">
                          <span className="truncate font-mono text-[#0F172A]">
                            {item.entityId ?? "—"}
                          </span>
                          {item.entityId ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => void handleCopyEntityId()}
                            >
                              {copiedId ? (
                                <Check className="size-3" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                              <span>{copiedId ? "Copied" : "Copy"}</span>
                            </Button>
                          ) : null}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B]">Action Code</dt>
                        <dd className="mt-0.5 font-mono text-[#334155]">
                          {item.action}
                        </dd>
                      </div>
                    </dl>
                  </section>
                </div>

                <section className="space-y-2 border border-[#E2E8F0] bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Event Context & Metadata
                    </h3>
                    {metadataEntries.length > 0 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setShowRawJson((prev) => !prev)}
                        className="text-xs text-[#3A5578]"
                      >
                        {showRawJson ? "Structured View" : "Raw JSON"}
                      </Button>
                    ) : null}
                  </div>

                  {metadataEntries.length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      No additional metadata recorded for this event.
                    </p>
                  ) : showRawJson ? (
                    <pre className="max-h-56 overflow-auto border border-[#E2E8F0] bg-[#F2F2F2]/60 p-3 font-mono text-xs text-[#0F172A]">
                      {JSON.stringify(item.metadata, null, 2)}
                    </pre>
                  ) : (
                    <dl className="grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      {metadataEntries.map(([key, value]) => (
                        <div key={key} className="min-w-0">
                          <dt className="font-medium text-[#64748B]">{key}</dt>
                          <dd className="mt-0.5 font-mono wrap-anywhere text-[#0F172A]">
                            {typeof value === "object" && value !== null
                              ? JSON.stringify(value)
                              : String(value ?? "—")}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </section>
              </>
            )}
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
