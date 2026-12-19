import { prisma } from '../../../lib/index.js';
import { ConflictError, ValidationError } from '../../../shared/exceptions/index.js';
import type { IResultRepository } from '../repository/result.repository.interface.js';
import type {
  AdvisorEvaluationRosterMember,
  AdvisorEvaluationSourceSnapshot,
} from '../types/advisor-evaluation.types.js';
import { isCycleActiveAt } from './academic-cycle-resolution.service.js';
import { calculateAdvisorIndividualMark } from './advisor-evaluation-scoring.util.js';

export async function isCurrentAcademicCycle(
  academicCycleId: string,
  repo: IResultRepository,
  now: Date = new Date(),
): Promise<boolean> {
  if (repo.isMockRepository === true) {
    return false;
  }
  const cycles = await repo.listAcademicCycles();
  const activeCycles = cycles.filter((c) => isCycleActiveAt(c, now));
  if (activeCycles.length > 1) {
    throw new ConflictError(
      'Multiple overlapping active academic cycles detected; cannot resolve current-cycle policy safely',
    );
  }
  if (activeCycles.length === 0) {
    return false;
  }
  return activeCycles[0]!.id === academicCycleId;
}

export async function resolveApprovedAdvisorEvaluationSource(params: {
  groupId: string;
  academicCycleId: string;
  studentProfileId: string;
}): Promise<AdvisorEvaluationSourceSnapshot> {
  const evaluation = await prisma.advisorFinalEvaluation.findUnique({
    where: {
      groupId_academicCycleId: {
        groupId: params.groupId,
        academicCycleId: params.academicCycleId,
      },
    },
    include: {
      students: {
        where: { studentId: params.studentProfileId },
      },
    },
  });

  if (!evaluation) {
    throw new ValidationError(
      'Cannot finalize current-cycle result: Advisor Evaluation has not been created',
    );
  }

  if (evaluation.status !== 'APPROVED' || evaluation.approvedVersion === null) {
    throw new ValidationError(
      `Cannot finalize current-cycle result: Advisor Evaluation is ${evaluation.status} (must be APPROVED)`,
    );
  }

  const roster = evaluation.rosterSnapshot as AdvisorEvaluationRosterMember[] | null;
  if (roster && !roster.some((m) => m.studentId === params.studentProfileId)) {
    throw new ValidationError(
      'Cannot finalize current-cycle result: student is not in the approved Advisor Evaluation roster',
    );
  }

  const studentRow = evaluation.students[0];
  if (!studentRow) {
    throw new ValidationError(
      'Cannot finalize current-cycle result: student scores are missing from the approved Advisor Evaluation',
    );
  }

  if (
    evaluation.cp6Mark === null ||
    studentRow.cp1Mark === null ||
    studentRow.cp2Mark === null ||
    studentRow.cp3Mark === null ||
    studentRow.cp4Mark === null ||
    studentRow.cp5Mark === null
  ) {
    throw new ValidationError(
      'Cannot finalize current-cycle result: approved Advisor Evaluation has incomplete CP1-CP6 scores',
    );
  }

  const cp1Mark = Number(studentRow.cp1Mark);
  const cp2Mark = Number(studentRow.cp2Mark);
  const cp3Mark = Number(studentRow.cp3Mark);
  const cp4Mark = Number(studentRow.cp4Mark);
  const cp5Mark = Number(studentRow.cp5Mark);
  const cp6Mark = Number(evaluation.cp6Mark);

  const individualMark = calculateAdvisorIndividualMark({
    cp1Mark,
    cp2Mark,
    cp3Mark,
    cp4Mark,
    cp5Mark,
    cp6Mark,
  });

  return {
    evaluationId: evaluation.id,
    approvedVersion: evaluation.approvedVersion,
    rubricVersion: evaluation.rubricVersion,
    cp1Mark,
    cp2Mark,
    cp3Mark,
    cp4Mark,
    cp5Mark,
    cp6Mark,
    individualMark,
  };
}
