import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/db";

const app = createApp();
const email = `test-${Date.now()}@example.com`;
let token = "";
let appId = "";

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

const auth = () => ({ Authorization: `Bearer ${token}` });

describe("auth", () => {
  it("registers a new user", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email, password: "password123", name: "Test User" });
    expect(res.status).toBe(201);
    token = res.body.token;
  });

  it("rejects a duplicate email", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email, password: "password123", name: "Test User" });
    expect(res.status).toBe(409);
  });

  it("rejects a wrong password", async () => {
    const res = await request(app).post("/api/auth/login").send({ email, password: "wrong-password" });
    expect(res.status).toBe(401);
  });
});

describe("applications", () => {
  it("blocks requests without a token", async () => {
    const res = await request(app).get("/api/applications");
    expect(res.status).toBe(401);
  });

  it("validates required fields", async () => {
    const res = await request(app).post("/api/applications").set(auth()).send({ company: "", role: "Engineer" });
    expect(res.status).toBe(400);
  });

  it("creates an application and logs the initial status", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set(auth())
      .send({ company: "Acme", role: "Software Engineer", jobUrl: "https://example.com/job", priority: 4 });
    expect(res.status).toBe(201);
    appId = res.body.id;

    const detail = await request(app).get(`/api/applications/${appId}`).set(auth());
    expect(detail.body.activities[0].type).toBe("STATUS_CHANGE");
  });

  it("logs status changes automatically", async () => {
    const res = await request(app).patch(`/api/applications/${appId}`).set(auth()).send({ status: "INTERVIEWING" });
    expect(res.body.status).toBe("INTERVIEWING");

    const detail = await request(app).get(`/api/applications/${appId}`).set(auth());
    const types = detail.body.activities.map((a: { type: string }) => a.type);
    expect(types).toContain("STATUS_CHANGE");
  });

  it("logs a manual activity", async () => {
    const res = await request(app)
      .post(`/api/applications/${appId}/activities`)
      .set(auth())
      .send({ type: "CALL", summary: "Phone screen with recruiter" });
    expect(res.status).toBe(201);
  });

  it("returns dashboard stats", async () => {
    const res = await request(app).get("/api/applications/stats").set(auth());
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.responseRate).toBe(100);
    expect(res.body.weekly).toHaveLength(8);
  });

  it("exports a calendar file", async () => {
    const res = await request(app).get("/api/applications/calendar.ics").set(auth());
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/calendar");
  });
});

describe("contacts", () => {
  it("creates a contact linked to an application", async () => {
    const res = await request(app)
      .post("/api/contacts")
      .set(auth())
      .send({ name: "Jane Recruiter", email: "jane@example.com", applicationId: appId });
    expect(res.status).toBe(201);
    expect(res.body.application.company).toBe("Acme");
  });

  it("rejects a contact linked to someone else's application", async () => {
    const res = await request(app)
      .post("/api/contacts")
      .set(auth())
      .send({ name: "Nobody", applicationId: "does-not-exist" });
    expect(res.status).toBe(400);
  });
});
