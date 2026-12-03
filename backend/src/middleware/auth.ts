import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config";
import { prisma } from "../db";

export interface AuthRequest extends Request {
  userId?: string;
}

const EXPIRED = "Session expired. Please log in again.";

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  let sub: string;
  try {
    sub = (jwt.verify(header.slice(7), JWT_SECRET) as { sub: string }).sub;
  } catch {
    return res.status(401).json({ error: EXPIRED });
  }

  // Make sure the account still exists (it won't after a database reset)
  const exists = await prisma.user.findUnique({ where: { id: sub }, select: { id: true } });
  if (!exists) {
    return res.status(401).json({ error: EXPIRED });
  }

  req.userId = sub;
  next();
}
