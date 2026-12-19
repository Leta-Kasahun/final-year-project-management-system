"use client";

import type { ReactNode } from "react";
import { SideDrawer } from "@/shared/components";

interface ProposalDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string | undefined;
  badge?: ReactNode;
  children: ReactNode;
}

export function ProposalDrawer(props: ProposalDrawerProps) {
  return <SideDrawer {...props} />;
}
