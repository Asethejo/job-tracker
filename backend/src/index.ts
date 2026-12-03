import { createApp } from "./app";
import { prisma } from "./db";

const app = createApp();
const port = Number(process.env.PORT) || 4000;

const server = app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});

process.on("SIGINT", async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
});
