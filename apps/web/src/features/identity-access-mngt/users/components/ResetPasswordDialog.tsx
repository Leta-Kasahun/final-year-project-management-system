"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { notify } from "@/shared/utils";
import type { UserCredentialsResult } from "../types";

interface ResetPasswordDialogProps {
  result: UserCredentialsResult | null;
  onClose: () => void;
}

export function ResetPasswordDialog({
  result,
  onClose,
}: ResetPasswordDialogProps) {
  const handleCopyAndClose = async () => {
    if (!result) return;
    const text = `Username: ${result.credentials.username}\nTemporary Password: ${result.credentials.temporaryPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      notify.success("Credentials copied");
    } catch {
      notify.error("Failed to copy credentials");
    }
    onClose();
  };

  return (
    <Dialog open={Boolean(result)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-none border-[#E2E8F0] bg-white sm:max-w-md">
        <DialogHeader className="border-b border-[#E2E8F0] pb-3">
          <DialogTitle className="text-lg font-semibold text-[#0F172A]">
            Password Reset
          </DialogTitle>
        </DialogHeader>

        {result ? (
          <div className="space-y-4 pt-2">
            <div className="border border-[#E2E8F0] bg-[#EAF7FE] p-4 text-sm text-[#0F172A]">
              <p>
                Username:{" "}
                <span className="font-mono font-semibold">
                  {result.credentials.username}
                </span>
              </p>
              <p className="mt-1">
                Temporary Password:{" "}
                <span className="font-mono font-semibold">
                  {result.credentials.temporaryPassword}
                </span>
              </p>
            </div>

            <Button
              type="button"
              onClick={handleCopyAndClose}
              className="h-10 w-full rounded-none bg-[#48B5E8] text-white hover:bg-[#279FD8] cursor-pointer"
            >
              <Copy className="size-4" />
              <span>Copy Credentials</span>
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
