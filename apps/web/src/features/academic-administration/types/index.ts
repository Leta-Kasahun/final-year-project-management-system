export interface AcademicCycle {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  _count?: {
    registrations: number;
    groups: number;
  };
}

export interface CycleRegistration {
  id: string;
  cycleId: string;
  registeredAt: string;
  student: {
    id: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      username: string;
      studentId: string | null;
    };
    memberships: Array<{ groupId: string }>;
  };
}

export interface GroupMember {
  id: string;
  isLeader: boolean;
  joinedAt: string;
  leftAt: string | null;
  student: {
    id: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      studentId: string | null;
    };
  };
}

export interface AdvisorAssignment {
  id: string;
  assignedAt: string;
  endedAt: string | null;
  advisor: {
    id: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
    };
  };
}

export interface ProjectGroup {
  id: string;
  name: string;
  academicCycleId: string;
  createdAt: string;
  academicCycle: AcademicCycle;
  members: GroupMember[];
  advisorAssignments: AdvisorAssignment[];
}

export interface CreateCyclePayload {
  name: string;
  startDate: string;
  endDate: string;
}

export type UpdateCyclePayload = CreateCyclePayload;

export interface CreateGroupPayload {
  name: string;
  cycleId: string;
  studentUserIds: string[];
}