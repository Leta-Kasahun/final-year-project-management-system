"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UiState {
  sidebarOpen: boolean;
  activePath: string;
  expandedGroups: Record<string, boolean>;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setActivePath: (path: string) => void;
  toggleGroup: (groupKey: string) => void;
  setGroupExpanded: (groupKey: string, expanded: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      activePath: "",
      expandedGroups: {},
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () =>
        set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setActivePath: (path) => set({ activePath: path }),
      toggleGroup: (groupKey) =>
        set((state) => ({
          expandedGroups: {
            ...state.expandedGroups,
            [groupKey]: !state.expandedGroups[groupKey],
          },
        })),
      setGroupExpanded: (groupKey, expanded) =>
        set((state) => ({
          expandedGroups: {
            ...state.expandedGroups,
            [groupKey]: expanded,
          },
        })),
    }),
    {
      name: "fypms-ui-store",
    },
  ),
);
