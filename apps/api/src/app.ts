import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { appConfig, env } from "./config/index.js";
import { academicRouter } from "./modules/academic-administration/index.js";
import {
  apiRateLimiter,
  errorHandler,
  notFoundHandler,
} from "./middlewares/index.js";
import {
  createModule10Repository,
  createResultRouter,
} from "./modules/grade-calculation-result-publication/index.js";
import { auditRouter } from "./modules/identity-access-mngt/audit/index.js";
import { authRouter } from "./modules/identity-access-mngt/auth/index.js";
import { provisioningRouter } from "./modules/identity-access-mngt/provisioning/index.js";
import { userRouter } from "./modules/identity-access-mngt/users/index.js";
import { reportingRouter } from "./modules/reporting/index.js";
import { proposalRouter } from "./modules/proposal-management/index.js";
import { titleRouter } from "./modules/project-title-managment-examination/index.js";
import { workspaceRouter } from "./modules/project-workspace/index.js";
import { taskRouter } from "./modules/task-planning-progress/index.js";
import { supervisionRouter } from "./modules/advisor-supervision/index.js";
import { defenseRouter } from "./modules/final-defense-grading/index.js";
import { appealRouter } from "./modules/appeal-management/index.js";
import { notificationRouter } from "./modules/notification-management/index.js";

export const app = express();

app.use(helmet());
app.use(cors(appConfig.cors));
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(apiRateLimiter);

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    environment: appConfig.env,
  });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/audit-logs", auditRouter);
app.use("/api/v1/provisioning", provisioningRouter);
app.use("/api/v1/academic", academicRouter);
app.use("/api/v1/titles", titleRouter);
app.use("/api/v1/proposals", proposalRouter);
app.use("/api/v1/workspace", workspaceRouter);
app.use("/api/v1/tasks", taskRouter);
app.use("/api/v1/supervision", supervisionRouter);
app.use("/api/v1/defenses", defenseRouter);
app.use("/api/v1/appeals", appealRouter);
app.use("/api/v1/reporting", reportingRouter);
app.use("/api/v1/notifications", notificationRouter);

const module10Repo = createModule10Repository({
  nodeEnv: env.NODE_ENV,
  mockMode: env.MODULE10_MOCK_MODE,
});
app.use(
  "/api/v1/results",
  createResultRouter(module10Repo.repo, { isMockMode: module10Repo.isMockMode }),
);

app.use(notFoundHandler);
app.use(errorHandler);

