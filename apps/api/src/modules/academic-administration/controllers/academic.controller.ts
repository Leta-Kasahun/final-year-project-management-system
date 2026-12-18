
import type { Request, Response } from "express";
import {
  UnauthorizedError,
  asyncHandler,
} from "../../../shared/index.js";
import { academicService } from "../services/index.js";

function currentUser(req: Request) {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}

export const academicController = {
  createCycle: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.createCycle(req.body);
    res.status(201).json({ success: true, data: result });
  }),

  updateCycle: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.updateCycle(
      req.params.id as string,
      req.body,
    );
    res.status(200).json({ success: true, data: result });
  }),

  deleteCycle: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.deleteCycle(req.params.id as string);
    res.status(200).json({ success: true, data: result });
  }),

  listCycles: asyncHandler(async (_req: Request, res: Response) => {
    const result = await academicService.listCycles();
    res.status(200).json({ success: true, data: result });
  }),

  listRegistrations: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.listRegistrations(
      req.query.cycleId as string,
    );
    res.status(200).json({ success: true, data: result });
  }),

  registerStudent: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.registerStudent(req.body);
    res.status(201).json({ success: true, data: result });
  }),

  createGroup: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.createGroup(req.body);
    res.status(201).json({ success: true, data: result });
  }),

  addMember: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.addMember(
      req.params.id as string,
      req.body.studentUserId as string,
    );
    res.status(201).json({ success: true, data: result });
  }),

  removeMember: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.removeMember(
      req.params.memberId as string,
    );
    res.status(200).json({ success: true, data: result });
  }),

  setLeader: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.setLeader(
      req.params.id as string,
      req.params.memberId as string,
    );
    res.status(200).json({ success: true, data: result });
  }),

  assignAdvisor: asyncHandler(async (req: Request, res: Response) => {
    const result = await academicService.assignAdvisor(
      req.params.id as string,
      req.body.advisorUserId as string,
    );
    res.status(200).json({ success: true, data: result });
  }),

  listGroups: asyncHandler(async (req: Request, res: Response) => {
    const user = currentUser(req);

    const result = await academicService.listGroups({
      userId: user.id,
      role: user.role,
      ...(req.query.cycleId
        ? { cycleId: req.query.cycleId as string }
        : {}),
    });

    res.status(200).json({ success: true, data: result });
  }),
};
