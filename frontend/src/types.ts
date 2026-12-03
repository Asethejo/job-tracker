export type Status = "APPLIED" | "INTERVIEWING" | "OFFER" | "REJECTED";

export const STATUSES: Status[] = ["APPLIED", "INTERVIEWING", "OFFER", "REJECTED"];

export const STATUS_LABELS: Record<Status, string> = {
  APPLIED: "Applied",
  INTERVIEWING: "Interviewing",
  OFFER: "Offer",
  REJECTED: "Rejected",
};

export type ActivityType = "NOTE" | "EMAIL" | "CALL" | "INTERVIEW" | "FOLLOW_UP" | "STATUS_CHANGE";

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  NOTE: "Note",
  EMAIL: "Email",
  CALL: "Call",
  INTERVIEW: "Interview",
  FOLLOW_UP: "Follow-up sent",
  STATUS_CHANGE: "Status change",
};

export const USER_ACTIVITY_TYPES: ActivityType[] = ["NOTE", "EMAIL", "CALL", "INTERVIEW", "FOLLOW_UP"];

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  status: Status;
  appliedOn: string;
  followUpOn: string | null;
  notes: string | null;
  jobUrl: string | null;
  priority: number;
  updatedAt: string;
  interviewAt: string | null;
}

export interface Activity {
  id: string;
  type: ActivityType;
  summary: string;
  occurredAt: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string | null;
  title: string | null;
  applicationId: string | null;
  application: { company: string; role: string } | null;
}

export interface ApplicationDetail extends Application {
  activities: Activity[];
  contacts: Contact[];
}

export interface Stats {
  total: number;
  byStatus: Record<Status, number>;
  responseRate: number;
  interviewRate: number;
  offers: number;
  followUps: Application[];
  stale: Application[];
  upcomingInterviews: Application[];
  weekly: { weekStart: string; count: number }[];
}
