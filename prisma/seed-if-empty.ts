/**
 * Runs during `vercel-build`: loads the demo content only when the database has no tests yet,
 * so redeploys never wipe students' data. To reload content later, run `npm run db:seed`
 * against the database by hand (the seed refuses to run when real accounts exist).
 */
import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

async function main() {
  const prisma = new PrismaClient();
  try {
    const tests = await prisma.mockTest.count();
    if (tests > 0) {
      console.log(`[seed-if-empty] ${tests} tests found — skipping seed.`);
      return;
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log("[seed-if-empty] Empty database — seeding demo content…");
  execSync("tsx prisma/seed.ts", { stdio: "inherit" });
}

main().catch((error) => {
  console.error("[seed-if-empty] failed:", error);
  process.exit(1);
});
