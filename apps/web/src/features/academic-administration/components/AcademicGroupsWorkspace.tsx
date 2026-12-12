"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreateProjectGroupSection } from "./CreateProjectGroupSection";
import { ManageProjectGroupsSection } from "./ManageProjectGroupsSection";
import { GroupOverviewSection } from "./GroupOverviewSection";

type Section = "create" | "manage" | "overview";

const sections = [
  { id: "create" as const, label: "Create Project Group" },
  { id: "manage" as const, label: "Manage Project Groups" },
  { id: "overview" as const, label: "Group Overview" },
] as const;

export default function AcademicGroupsWorkspace() {
  const [activeSection, setActiveSection] = useState<Section>("create");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Project Groups
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Create groups, manage members, choose leaders, and assign advisors.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 border-b border-[#E2E8F0] pb-4">
        {sections.map((section) => (
          <Button
            key={section.id}
            type="button"
            variant={activeSection === section.id ? "default" : "outline"}
            onClick={() => setActiveSection(section.id)}
          >
            {section.label}
          </Button>
        ))}
      </div>

      {activeSection === "create" ? <CreateProjectGroupSection /> : null}
      {activeSection === "manage" ? <ManageProjectGroupsSection /> : null}
      {activeSection === "overview" ? <GroupOverviewSection /> : null}
    </div>
  );
}
