import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email").nullable().optional(),
  title: z.string().trim().max(100).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  applicationId: z.string().nullable().optional(),
});

async function applicationBelongsToUser(applicationId: string | null | undefined, userId: string) {
  if (!applicationId) return true;
  const app = await prisma.application.findFirst({ where: { id: applicationId, userId } });
  return Boolean(app);
}

const includeApp = { application: { select: { company: true, role: true } } };

router.get("/", async (req: AuthRequest, res) => {
  const contacts = await prisma.contact.findMany({
    where: { userId: req.userId! },
    include: includeApp,
    orderBy: { createdAt: "desc" },
  });
  res.json(contacts);
});

router.post("/", async (req: AuthRequest, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const userId = req.userId!;
  if (!(await applicationBelongsToUser(parsed.data.applicationId, userId))) {
    return res.status(400).json({ error: "Linked application not found" });
  }

  const contact = await prisma.contact.create({
    data: { ...parsed.data, userId },
    include: includeApp,
  });
  res.status(201).json(contact);
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const result = await prisma.contact.deleteMany({
    where: { id: String(req.params.id), userId: req.userId! },
  });
  if (result.count === 0) {
    return res.status(404).json({ error: "Contact not found" });
  }
  res.status(204).end();
});

export default router;
