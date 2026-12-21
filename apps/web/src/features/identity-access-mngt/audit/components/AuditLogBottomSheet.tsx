"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
  Activity,
  CircleCheck,
  CircleX,
  Monitor,
  Network,
  ScrollText,
  Shield,
  Smartphone,
  Tablet,
  Terminal,
  User,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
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
import { useUiStore } from "@/stores";
import { useAuditLogDetail } from "../hooks/useAuditLogs";
import type { AuditActorSummary, AuditLogItem } from "../types/audit.types";
import {
  buildAuditHeadline,
  extractDeviceBrowserOs,
  extractMetadataBreakdown,
  formatActorInitials,
  formatAuditAction,
  formatEntityTypeLabel,
  formatIpAddress,
  formatReadableUserAgent,
  formatRelativeTime,
  getAuditActionCategory,
  getAuditActionTone,
  type AuditDeviceBreakdown,
} from "../utils/audit-format";

interface AuditLogBottomSheetProps {
  readonly log: AuditLogItem | null;
  readonly onClose: () => void;
}

function ActionBadge({ action }: { action: string }) {
  const tone = getAuditActionTone(action);
  const styles =
    tone === "danger"
      ? {
          wrap: "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]",
          dot: "bg-[#DC2626]",
        }
      : tone === "info"
        ? {
            wrap: "border-[#BAE6FD] bg-[#EAF7FE] text-[#279FD8]",
            dot: "bg-[#48B5E8]",
          }
        : {
            wrap: "border-[#E2E8F0] bg-[#F2F2F2]/60 text-[#334155]",
            dot: "bg-[#64748B]",
          };

  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs font-medium ${styles.wrap}`}
    >
      <span
        data-circular="true"
        className={`size-1.5 shrink-0 rounded-full ${styles.dot}`}
        aria-hidden="true"
      />
      <span>{formatAuditAction(action)}</span>
    </span>
  );
}

function CategoryBadge({ action }: { action: string }) {
  const category = getAuditActionCategory(action);
  const isSecurity = category === "SECURITY";
  const Icon = isSecurity ? Shield : Activity;
  return (
    <span className="inline-flex items-center gap-1.5 border border-[#E2E8F0] bg-white px-2 py-0.5 text-xs font-medium text-[#3A5578]">
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span>{isSecurity ? "Security" : "Workflow"}</span>
    </span>
  );
}

function OutcomeIndicator({ action }: { action: string }) {
  const isFailure = getAuditActionTone(action) === "danger";
  const Icon = isFailure ? CircleX : CircleCheck;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <Icon
        className={`size-3.5 shrink-0 ${isFailure ? "text-[#DC2626]" : "text-[#279FD8]"}`}
        aria-hidden="true"
      />
      <span className={isFailure ? "font-medium text-[#DC2626]" : "text-[#64748B]"}>
        {isFailure ? "Attention" : "Recorded"}
      </span>
    </span>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 py-4 first:pt-1 last:pb-1">
      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
        <span className="text-[#3A5578]" aria-hidden="true">
          {icon}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-w-0 space-y-1 ${className}`}>
      <dt className="text-xs font-medium text-[#64748B]">{label}</dt>
      <dd className="min-w-0 text-sm text-[#0F172A]">{children}</dd>
    </div>
  );
}

function ActorBlock({ actor }: { actor: AuditActorSummary | null }) {
  const fullName = actor
    ? `${actor.firstName} ${actor.lastName}`.trim()
    : "System Automated";
  const subtitle = actor
    ? `@${actor.username} · ${ROLE_LABELS[actor.role]}`
    : "Automated background process";

  return (
    <div className="flex items-center gap-3">
      <span
        data-circular="true"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#3A5578] text-xs font-semibold text-white"
      >
        {formatActorInitials(actor)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium text-[#0F172A]">{fullName}</p>
        <p className="truncate text-xs text-[#64748B]">{subtitle}</p>
      </div>
    </div>
  );
}

function DeviceIcon({ device }: { device: AuditDeviceBreakdown["device"] }) {
  if (device === "Mobile") {
    return <Smartphone className="size-3.5 shrink-0 text-[#64748B]" />;
  }
  if (device === "Tablet") {
    return <Tablet className="size-3.5 shrink-0 text-[#64748B]" />;
  }
  if (device === "API client") {
    return <Terminal className="size-3.5 shrink-0 text-[#64748B]" />;
  }
  return <Monitor className="size-3.5 shrink-0 text-[#64748B]" />;
}

export function AuditLogBottomSheet({
  log,
  onClose,
}: AuditLogBottomSheetProps) {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const sidebarOffsetClass = sidebarOpen ? "lg:left-64" : "lg:left-16";

  const detailQuery = useAuditLogDetail(log?.id ?? null, Boolean(log));
  const item = detailQuery.data?.data ?? log;
  const breakdown = item ? extractMetadataBreakdown(item.metadata) : null;
  const deviceInfo = item
    ? extractDeviceBrowserOs(item.userAgent)
    : { device: "Unknown" as const, browser: "—", os: "—" };

  return (
    <Dialog open={Boolean(log)} onOpenChange={(next) => !next && onClose()}>
      <DialogPortal>
        <DialogOverlay
          className={`fixed inset-y-0 right-0 left-0 z-[60] bg-[#0F172A]/35 ${sidebarOffsetClass}`}
        />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className={`fixed right-0 bottom-0 left-0 z-[61] mx-auto flex max-h-[82vh] w-full max-w-4xl flex-col border-x border-t-2 border-[#E2E8F0] border-t-[#48B5E8] bg-white text-sm text-[#334155] shadow-2xl outline-none duration-200 data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-bottom ${sidebarOffsetClass}`}
        >
          <div className="shrink-0 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 pt-2.5 pb-4">
            <div
              className="mx-auto mb-2.5 h-1 w-10 bg-[#CBD5E1]"
              aria-hidden="true"
            />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {item ? (
                    <ActionBadge action={item.action} />
                  ) : (
                    <span className="border border-[#E2E8F0] bg-white px-2 py-0.5 text-xs font-medium text-[#334155]">
                      Audit Event
                    </span>
                  )}
                  {item ? <CategoryBadge action={item.action} /> : null}
                  {item ? (
                    <span className="border border-[#E2E8F0] bg-white px-2 py-0.5 text-xs font-medium text-[#3A5578]">
                      {formatEntityTypeLabel(item.entityType)}
                    </span>
                  ) : null}
                  {item ? <OutcomeIndicator action={item.action} /> : null}
                </div>

                <DialogTitle className="text-base font-semibold leading-snug text-[#0F172A]">
                  {item ? buildAuditHeadline(item) : "System Log Entry"}
                </DialogTitle>

                {item ? (
                  <p className="text-xs tabular-nums text-[#64748B]">
                    {formatDateTime(item.createdAt)} ·{" "}
                    {formatRelativeTime(item.createdAt)}
                  </p>
                ) : null}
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

          <div className="flex-1 overflow-y-auto px-5 py-3">
            {detailQuery.isError ? (
              <div className="mb-3">
                <ErrorAlert
                  error={detailQuery.error}
                  title="Unable to refresh audit details"
                />
              </div>
            ) : null}

            {!item ? (
              <FormSkeleton fields={3} />
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                <Section
                  icon={<User className="size-4" />}
                  title="Actor & Activity"
                >
                  <ActorBlock actor={item.actor} />

                  <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
                    <Field label="Module">
                      {formatEntityTypeLabel(item.entityType)}
                    </Field>
                    <Field label="Action">
                      {formatAuditAction(item.action)}
                    </Field>
                    <Field label="Recorded At">
                      {formatDateTime(item.createdAt)}
                    </Field>
                  </dl>
                </Section>

                <Section
                  icon={<ScrollText className="size-4" />}
                  title={
                    breakdown?.kind === "diff"
                      ? "Field Changes"
                      : "Recorded Event Details"
                  }
                >
                  {!breakdown || breakdown.rows.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      No additional details were recorded for this event.
                    </p>
                  ) : breakdown.kind === "diff" ? (
                    <div className="space-y-2">
                      {typeof breakdown.unchangedCount === "number" &&
                        breakdown.unchangedCount > 0 && (
                          <p className="text-xs text-[#64748B]">
                            {breakdown.rows.length} changed field(s) ·{" "}
                            {breakdown.unchangedCount} unchanged field(s)
                            omitted
                          </p>
                        )}
                      <div className="overflow-x-auto border border-[#E2E8F0]">
                        <table className="w-full text-sm">
                          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#64748B]">
                            <tr>
                              <th className="px-3 py-2 text-left font-medium">
                                Field
                              </th>
                              <th className="px-3 py-2 text-left font-medium">
                                Before
                              </th>
                              <th className="px-3 py-2 text-left font-medium">
                                After
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E8F0]">
                            {breakdown.rows.map((row) => (
                              <tr key={row.field} className="align-top">
                                <td className="px-3 py-2 font-medium text-[#0F172A]">
                                  {row.field}
                                </td>
                                <td className="px-3 py-2 break-words text-[#64748B] line-through decoration-[#DC2626]/50">
                                  {row.before ?? "—"}
                                </td>
                                <td className="px-3 py-2 break-words text-[#0F172A]">
                                  {row.after}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-[#E2E8F0]">
                      <table className="w-full text-sm">
                        <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#64748B]">
                          <tr>
                            <th className="w-1/3 px-3 py-2 text-left font-medium">
                              Field
                            </th>
                            <th className="px-3 py-2 text-left font-medium">
                              Value
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0]">
                          {breakdown.rows.map((row) => (
                            <tr key={row.field} className="align-top">
                              <td className="px-3 py-2 font-medium text-[#0F172A]">
                                {row.field}
                              </td>
                              <td className="px-3 py-2 break-words text-[#334155]">
                                {row.after}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Section>

                <Section
                  icon={<Network className="size-4" />}
                  title="Client & Network"
                >
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                    <Field label="IP Address">
                      <span className="font-mono text-xs">
                        {formatIpAddress(item.ipAddress)}
                      </span>
                    </Field>
                    <Field label="Device">
                      <span className="inline-flex items-center gap-1.5">
                        <DeviceIcon device={deviceInfo.device} />
                        <span>{deviceInfo.device}</span>
                      </span>
                    </Field>
                    <Field label="Browser">{deviceInfo.browser}</Field>
                    <Field label="OS">{deviceInfo.os}</Field>
                    {item.userAgent ? (
                      <Field label="Client Summary" className="sm:col-span-2">
                        <span className="text-sm text-[#334155]">
                          {formatReadableUserAgent(item.userAgent)}
                        </span>
                      </Field>
                    ) : null}
                  </dl>
                </Section>
              </div>
            )}
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
