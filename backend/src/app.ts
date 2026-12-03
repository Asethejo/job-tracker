import express, { NextFunction, Request, Response } from "express";
import path from "path";
import fs from "fs";
import { rateLimit } from "express-rate-limit";
import authRoutes from "./routes/auth";
import applicationRoutes from "./routes/applications";
import contactRoutes from "./routes/contacts";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1); // required behind Render's proxy so rate limiting sees real IPs
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many attempts. Please try again in 15 minutes." },
  });

  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use("/api/contacts", contactRoutes);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // In production, serve the built frontend from the same server
  const webDir = path.resolve(__dirname, "../../frontend/dist");
  if (fs.existsSync(webDir)) {
    app.use(express.static(webDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== "GET") return next();
      res.sendFile(path.join(webDir, "index.html"));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) {
      return res.status(400).json({ error: "Malformed JSON" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong on our side. Please try again." });
  });

  return app;
}
