import { Router } from "express";
import { db, usersTable, serversTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";

const router = Router();
router.use(requireAdmin);

router.get("/users", async (_req, res) => {
  const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);

  const serverCounts = await db
    .select({ userId: serversTable.userId, count: count() })
    .from(serversTable)
    .groupBy(serversTable.userId);

  const countMap = new Map(serverCounts.map((r) => [r.userId, Number(r.count)]));

  res.json(
    users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      packageId: u.packageId,
      apiKey: u.apiKey,
      serverCount: countMap.get(u.id) ?? 0,
      createdAt: u.createdAt.toISOString(),
    }))
  );
});

router.patch("/users/:id/package", async (req, res) => {
  const id = Number(req.params.id);
  const { packageId } = req.body as { packageId?: number | null };

  const [user] = await db
    .update(usersTable)
    .set({ packageId: packageId ?? null })
    .where(eq(usersTable.id, id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [serverCount] = await db
    .select({ count: count() })
    .from(serversTable)
    .where(eq(serversTable.userId, id));

  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    packageId: user.packageId,
    apiKey: user.apiKey,
    serverCount: Number(serverCount?.count ?? 0),
    createdAt: user.createdAt.toISOString(),
  });
});

router.delete("/users/:id", async (req, res) => {
  const id = Number(req.params.id);

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.json({ message: "User deleted" });
});

router.get("/servers", async (_req, res) => {
  const rows = await db
    .select({
      id: serversTable.id,
      serverName: serversTable.serverName,
      status: serversTable.status,
      domain: serversTable.domain,
      mainFile: serversTable.mainFile,
      createdAt: serversTable.createdAt,
      username: usersTable.username,
      email: usersTable.email,
    })
    .from(serversTable)
    .leftJoin(usersTable, eq(serversTable.userId, usersTable.id))
    .orderBy(serversTable.createdAt);

  res.json(
    rows.map((r) => ({
      id: r.id,
      serverName: r.serverName,
      status: r.status,
      domain: r.domain,
      mainFile: r.mainFile,
      username: r.username ?? "",
      email: r.email ?? "",
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.patch("/servers/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { status, domain } = req.body as { status?: string; domain?: string | null };

  const [updated] = await db
    .update(serversTable)
    .set({ status: status ?? "pending", domain: domain ?? null })
    .where(eq(serversTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, updated.userId)).limit(1);

  res.json({
    id: updated.id,
    serverName: updated.serverName,
    status: updated.status,
    domain: updated.domain,
    mainFile: updated.mainFile,
    username: user?.username ?? "",
    email: user?.email ?? "",
    createdAt: updated.createdAt.toISOString(),
  });
});

export default router;
