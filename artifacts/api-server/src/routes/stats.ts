import { Router } from "express";
import { db, usersTable, serversTable } from "@workspace/db";
import { count, eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (_req, res) => {
  const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(usersTable);
  const [{ totalServers }] = await db.select({ totalServers: count() }).from(serversTable);
  const [{ runningServers }] = await db
    .select({ runningServers: count() })
    .from(serversTable)
    .where(eq(serversTable.status, "running"));
  const [{ pendingServers }] = await db
    .select({ pendingServers: count() })
    .from(serversTable)
    .where(eq(serversTable.status, "pending"));

  res.json({
    totalUsers: Number(totalUsers),
    totalServers: Number(totalServers),
    runningServers: Number(runningServers),
    pendingServers: Number(pendingServers),
  });
});

export default router;
