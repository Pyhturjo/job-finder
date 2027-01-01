import type { JobStatus } from "./labels";

export const boardColumns = ["saved", "applied", "interviewing", "offer"] as const;
export const endedStatuses: readonly JobStatus[] = ["rejected", "withdrawn"];

export const NO_REPLY_DAYS = 30;

// An application without any change for 30 days probably gets no answer.
export const hasNoReply = (status: JobStatus, days: number | null) =>
  status === "applied" && days !== null && days >= NO_REPLY_DAYS;
