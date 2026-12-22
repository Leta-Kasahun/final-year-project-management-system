"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DrawerKeyValueList,
  DrawerSection,
  SideDrawer,
} from "@/shared/components";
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
    <SideDrawer
      open={Boolean(result)}
      onClose={onClose}
      size="md"
      title="Password Reset"
      subtitle="Share these temporary credentials securely with the user."
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
          >
            Close
          </Button>
          <Button
            type="button"
            onClick={handleCopyAndClose}
            className="h-9 cursor-pointer rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8]"
          >
            <Copy className="size-4" />
            <span>Copy Credentials</span>
          </Button>
        </div>
      }
    >
      {result ? (
        <DrawerSection title="Temporary Credentials">
          <DrawerKeyValueList
            items={[
              {
                label: "Username",
                value: result.credentials.username,
                mono: true,
              },
              {
                label: "Temporary Password",
                value: result.credentials.temporaryPassword,
                mono: true,
              },
            ]}
          />
        </DrawerSection>
      ) : null}
    </SideDrawer>
  );
}
