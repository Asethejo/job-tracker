import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const DAY = 24 * 60 * 60 * 1000;
const statusValues = ["APPLIED", "INTERVIEWING", "OFFER", "REJECTED"] as const;
const activityValues = ["NOTE", "EMAIL", "CALL", "INTERVIEW", "FOLLOW_UP"] as const;
const statusLabels: Record<string, string> = {
  APPLIED: "Applied",
  INTERVIEWING: "Interviewing",
  OFFER: "Offer",
  REJECTED: "Rejected",
};
const openStatuses: ("APPLIED" | "INTERVIEWING")[] = ["APPLIED", "INTERVIEWING"];

const applicationSchema = z.object({
  company: z.string().trim().min(1, "Company is required").max(120),
  role: z.string().trim().min(1, "Role is required").max(120),
  status: z.enum(statusValues).optional(),
  appliedOn: z.coerce.date().optional(),
  followUpOn: z.coerce.date().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  jobUrl: z.string().url("Job link must be a valid URL").max(500).nullable().optional(),
  priority: z.number().int().min(0).max(5).optional(),
  interviewAt: z.coerce.date().nullable().optional(),
});

const activitySchema = z.object({
  type: z.enum(activityValues),
  summary: z.string().trim().min(1, "Describe the activity").max(500),
});

const filterSchema = z.object({
  status: z.enum(statusValues).optional(),
  search: z.string().trim().optional(),
});

const firstError = (err: z.ZodError) => err.issues[0].message;

async function findOwned(id: string, userId: string) {
  return prisma.application.findFirst({ where: { id, userId } });
}

// List applications with optional filters
router.get("/", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const filters = filterSchema.safeParse(req.query);
  if (!filters.success) {
    return res.status(400).json({ error: "Invalid filters" });
  }

  const { status, search } = filters.data;
  const where: Prisma.ApplicationWhereInput = { userId };
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { company: { contains: search, mode: "insensitive" } },
      { role: { contains: search, mode: "insensitive" } },
    ];
  }

  const apps = await prisma.application.findMany({
    where,
    orderBy: { appliedOn: "desc" },
  });
  res.json(apps);
});

// Dashboard metrics, follow-ups due, stale applications, weekly activity
// (defined before "/:id" so "stats" is not treated as an id)
router.get("/stats", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * DAY);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const eightWeeksAgo = new Date(now.getTime() - 56 * DAY);

  const [total, groups, followUps, stale, recent] = await Promise.all([
    prisma.application.count({ where: { userId } }),
    prisma.application.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.application.findMany({
      where: { userId, status: { in: openStatuses }, followUpOn: { lte: endOfToday } },
      orderBy: { followUpOn: "asc" },
      take: 10,
    }),
    prisma.application.findMany({
      where: { userId, status: { in: openStatuses }, updatedAt: { lt: weekAgo } },
      orderBy: { updatedAt: "asc" },
      take: 10,
    }),
    prisma.application.findMany({
      where: { userId, appliedOn: { gte: eightWeeksAgo } },
      select: { appliedOn: true },
    }),
  ]);

  const byStatus: Record<string, number> = Object.fromEntries(statusValues.map((s) => [s, 0]));
  for (const g of groups) {
    byStatus[g.status] = g._count._all;
  }

  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const responded = total - byStatus.APPLIED;

  const weekly = Array.from({ length: 8 }, (_, i) => {
    const start = new Date(now.getTime() - (8 - i) * 7 * DAY);
    const end = new Date(now.getTime() - (7 - i) * 7 * DAY);
    return {
      weekStart: start.toISOString(),
      count: recent.filter((r) => r.appliedOn >= start && r.appliedOn < end).length,
    };
  });

  const upcomingInterviews = await prisma.application.findMany({
    where: { userId, interviewAt: { gte: now } },
    orderBy: { interviewAt: "asc" },
    take: 5,
  });

  res.json({
    total,
    byStatus,
    responseRate: pct(responded),
    interviewRate: pct(byStatus.INTERVIEWING + byStatus.OFFER),
    offers: byStatus.OFFER,
    followUps,
    stale,
    weekly,
    upcomingInterviews,
  });
});

// Follow-up reminders as an .ics calendar file
router.get("/calendar.ics", async (req: AuthRequest, res) => {
  const apps = await prisma.application.findMany({
    where: { userId: req.userId!, status: { in: openStatuses }, followUpOn: { not: null } },
    orderBy: { followUpOn: "asc" },
  });

  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const day = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");
  const esc = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/[;,]/g, (m) => "\\" + m).replace(/\r?\n/g, "\\n");

  const events = apps.map((a) =>
    [
      "BEGIN:VEVENT",
      `UID:${a.id}@job-tracker`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART;VALUE=DATE:${day(a.followUpOn!)}`,
      `SUMMARY:${esc(`Follow up: ${a.company} (${a.role})`)}`,
      `DESCRIPTION:${esc(a.jobUrl ? `Job posting: ${a.jobUrl}` : "Job application follow-up")}`,
      "END:VEVENT",
    ].join("\r\n")
  );

  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Job Tracker//EN", ...events, "END:VCALENDAR"].join("\r\n");
  res
    .set({
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="follow-ups.ics"',
    })
    .send(body);
});

router.post("/", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const parsed = applicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: firstError(parsed.error) });
  }

  const status = parsed.data.status ?? "APPLIED";
  const app = await prisma.application.create({
    data: {
      ...parsed.data,
      userId,
      activities: {
        create: { type: "STATUS_CHANGE", summary: `Added as ${statusLabels[status]}` },
      },
    },
  });
  res.status(201).json(app);
});

// Single application with its activity timeline and linked contacts
router.get("/:id", async (req: AuthRequest, res) => {
  const app = await prisma.application.findFirst({
    where: { id: String(req.params.id), userId: req.userId! },
    include: {
      activities: { orderBy: { occurredAt: "desc" } },
      contacts: true,
    },
  });
  if (!app) {
    return res.status(404).json({ error: "Application not found" });
  }
  res.json(app);
});

router.patch("/:id", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const parsed = applicationSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: firstError(parsed.error) });
  }

  const existing = await findOwned(id, req.userId!);
  if (!existing) {
    return res.status(404).json({ error: "Application not found" });
  }

  const data = parsed.data;
  const statusChanged = data.status !== undefined && data.status !== existing.status;

  const updated = await prisma.application.update({
    where: { id },
    data: {
      ...data,
      ...(statusChanged
        ? {
            activities: {
              create: {
                type: "STATUS_CHANGE",
                summary: `Status changed to ${statusLabels[data.status!]}`,
              },
            },
          }
        : {}),
    },
  });
  res.json(updated);
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const result = await prisma.application.deleteMany({
    where: { id: String(req.params.id), userId: req.userId! },
  });
  if (result.count === 0) {
    return res.status(404).json({ error: "Application not found" });
  }
  res.status(204).end();
});

// Log an activity (also refreshes the "last updated" time so it isn't flagged as stale)
router.post("/:id/activities", async (req: AuthRequest, res) => {
  const parsed = activitySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: firstError(parsed.error) });
  }

  const app = await findOwned(String(req.params.id), req.userId!);
  if (!app) {
    return res.status(404).json({ error: "Application not found" });
  }

  const activity = await prisma.activity.create({
    data: { ...parsed.data, applicationId: app.id },
  });
  await prisma.application.update({
    where: { id: app.id },
    data: { updatedAt: new Date() },
  });
  res.status(201).json(activity);
});

router.delete("/:id/activities/:activityId", async (req: AuthRequest, res) => {
  const app = await findOwned(String(req.params.id), req.userId!);
  if (!app) {
    return res.status(404).json({ error: "Application not found" });
  }
  const result = await prisma.activity.deleteMany({
    where: { id: String(req.params.activityId), applicationId: app.id },
  });
  if (result.count === 0) {
    return res.status(404).json({ error: "Activity not found" });
  }
  res.status(204).end();
});

export default router;
