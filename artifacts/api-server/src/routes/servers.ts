import { Router } from "express";
import { db, serversTable, serverFilesTable, serverLogsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import multer from "multer";
import AdmZip from "adm-zip";
import path from "path";
import fs from "fs";
import { execSync } from "child_process";

const router = Router();
router.use(requireAuth);

const UPLOADS_DIR = process.env.UPLOADS_DIR || "/tmp/bdx-hosting";

function getUserDir(userId: number, serverId: number) {
  return path.join(UPLOADS_DIR, `user_${userId}`, `server_${serverId}`);
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.get("/", async (req, res) => {
  const servers = await db
    .select()
    .from(serversTable)
    .where(eq(serversTable.userId, req.session.userId!))
    .orderBy(desc(serversTable.createdAt));

  res.json(
    servers.map((s) => ({
      id: s.id,
      userId: s.userId,
      serverName: s.serverName,
      domain: s.domain,
      mainFile: s.mainFile,
      status: s.status,
      runCommand: s.runCommand,
      createdAt: s.createdAt.toISOString(),
    }))
  );
});

router.post("/", async (req, res) => {
  const { serverName } = req.body as { serverName?: string };
  if (!serverName) {
    res.status(400).json({ error: "serverName is required" });
    return;
  }

  const [server] = await db
    .insert(serversTable)
    .values({ userId: req.session.userId!, serverName, status: "pending" })
    .returning();

  const dir = getUserDir(req.session.userId!, server.id);
  fs.mkdirSync(dir, { recursive: true });

  res.status(201).json({
    id: server.id,
    userId: server.userId,
    serverName: server.serverName,
    domain: server.domain,
    mainFile: server.mainFile,
    status: server.status,
    runCommand: server.runCommand,
    createdAt: server.createdAt.toISOString(),
  });
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [server] = await db
    .select()
    .from(serversTable)
    .where(and(eq(serversTable.id, id), eq(serversTable.userId, req.session.userId!)))
    .limit(1);

  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  const files = await db
    .select()
    .from(serverFilesTable)
    .where(eq(serverFilesTable.serverId, id))
    .orderBy(desc(serverFilesTable.uploadedAt));

  const logs = await db
    .select()
    .from(serverLogsTable)
    .where(eq(serverLogsTable.serverId, id))
    .orderBy(desc(serverLogsTable.createdAt))
    .limit(50);

  res.json({
    id: server.id,
    userId: server.userId,
    serverName: server.serverName,
    domain: server.domain,
    mainFile: server.mainFile,
    status: server.status,
    runCommand: server.runCommand,
    createdAt: server.createdAt.toISOString(),
    files: files.map((f) => ({
      id: f.id,
      filename: f.filename,
      filetype: f.filetype,
      uploadedAt: f.uploadedAt.toISOString(),
    })),
    logs: logs.map((l) => ({
      id: l.id,
      action: l.action,
      output: l.output,
      createdAt: l.createdAt.toISOString(),
    })),
  });
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [server] = await db
    .select()
    .from(serversTable)
    .where(and(eq(serversTable.id, id), eq(serversTable.userId, req.session.userId!)))
    .limit(1);

  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  await db.delete(serverLogsTable).where(eq(serverLogsTable.serverId, id));
  await db.delete(serverFilesTable).where(eq(serverFilesTable.serverId, id));
  await db.delete(serversTable).where(eq(serversTable.id, id));

  const dir = getUserDir(req.session.userId!, id);
  fs.rmSync(dir, { recursive: true, force: true });

  res.json({ message: "Server deleted" });
});

router.post("/:id/setmain", async (req, res) => {
  const id = Number(req.params.id);
  const { mainFile, runCommand } = req.body as { mainFile?: string; runCommand?: string | null };

  const [server] = await db
    .select()
    .from(serversTable)
    .where(and(eq(serversTable.id, id), eq(serversTable.userId, req.session.userId!)))
    .limit(1);

  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  const [updated] = await db
    .update(serversTable)
    .set({ mainFile: mainFile ?? null, runCommand: runCommand ?? null })
    .where(eq(serversTable.id, id))
    .returning();

  res.json({
    id: updated.id,
    userId: updated.userId,
    serverName: updated.serverName,
    domain: updated.domain,
    mainFile: updated.mainFile,
    status: updated.status,
    runCommand: updated.runCommand,
    createdAt: updated.createdAt.toISOString(),
  });
});

router.post("/:id/run", async (req, res) => {
  const id = Number(req.params.id);
  const { command } = req.body as { command?: string };

  if (!command) {
    res.status(400).json({ error: "command is required" });
    return;
  }

  const [server] = await db
    .select()
    .from(serversTable)
    .where(and(eq(serversTable.id, id), eq(serversTable.userId, req.session.userId!)))
    .limit(1);

  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  const dir = getUserDir(req.session.userId!, id);
  fs.mkdirSync(dir, { recursive: true });

  let output = "";
  try {
    output = execSync(command, { cwd: dir, timeout: 30000, encoding: "utf8", stdio: "pipe" });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "stdout" in err && "stderr" in err) {
      const execErr = err as { stdout: string; stderr: string };
      output = (execErr.stdout || "") + (execErr.stderr || "") || "Command failed";
    } else {
      output = String(err);
    }
  }

  const [log] = await db
    .insert(serverLogsTable)
    .values({ userId: req.session.userId!, serverId: id, action: command, output: output || "(no output)" })
    .returning();

  res.json({
    id: log.id,
    action: log.action,
    output: log.output,
    createdAt: log.createdAt.toISOString(),
  });
});

router.post("/:id/install", async (req, res) => {
  const id = Number(req.params.id);
  const { packages } = req.body as { packages?: string };

  if (!packages) {
    res.status(400).json({ error: "packages is required" });
    return;
  }

  const [server] = await db
    .select()
    .from(serversTable)
    .where(and(eq(serversTable.id, id), eq(serversTable.userId, req.session.userId!)))
    .limit(1);

  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  const dir = getUserDir(req.session.userId!, id);
  fs.mkdirSync(dir, { recursive: true });

  const safePackages = packages.replace(/[;&|`$]/g, "");
  let output = "";
  try {
    output = execSync(`pip install ${safePackages} 2>&1`, {
      cwd: dir,
      timeout: 60000,
      encoding: "utf8",
    });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "stdout" in err) {
      output = (err as { stdout: string }).stdout || "Install failed";
    } else {
      output = String(err);
    }
  }

  const [log] = await db
    .insert(serverLogsTable)
    .values({ userId: req.session.userId!, serverId: id, action: `pip install ${safePackages}`, output: output || "(no output)" })
    .returning();

  res.json({
    id: log.id,
    action: log.action,
    output: log.output,
    createdAt: log.createdAt.toISOString(),
  });
});

router.get("/:id/files", async (req, res) => {
  const id = Number(req.params.id);

  const [server] = await db
    .select()
    .from(serversTable)
    .where(and(eq(serversTable.id, id), eq(serversTable.userId, req.session.userId!)))
    .limit(1);

  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  const files = await db
    .select()
    .from(serverFilesTable)
    .where(eq(serverFilesTable.serverId, id))
    .orderBy(desc(serverFilesTable.uploadedAt));

  res.json(
    files.map((f) => ({
      id: f.id,
      filename: f.filename,
      filetype: f.filetype,
      uploadedAt: f.uploadedAt.toISOString(),
    }))
  );
});

router.get("/:id/logs", async (req, res) => {
  const id = Number(req.params.id);

  const [server] = await db
    .select()
    .from(serversTable)
    .where(and(eq(serversTable.id, id), eq(serversTable.userId, req.session.userId!)))
    .limit(1);

  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  const logs = await db
    .select()
    .from(serverLogsTable)
    .where(eq(serverLogsTable.serverId, id))
    .orderBy(desc(serverLogsTable.createdAt))
    .limit(100);

  res.json(
    logs.map((l) => ({
      id: l.id,
      action: l.action,
      output: l.output,
      createdAt: l.createdAt.toISOString(),
    }))
  );
});

router.post("/:id/upload", upload.single("zipfile"), async (req, res) => {
  const id = Number(req.params.id);

  const [server] = await db
    .select()
    .from(serversTable)
    .where(and(eq(serversTable.id, id), eq(serversTable.userId, req.session.userId!)))
    .limit(1);

  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  const dir = getUserDir(req.session.userId!, id);
  fs.mkdirSync(dir, { recursive: true });

  const zip = new AdmZip(req.file.buffer);
  zip.extractAllTo(dir, true);

  const entries = zip.getEntries();

  for (const entry of entries) {
    if (!entry.isDirectory) {
      const ext = path.extname(entry.entryName).slice(1) || null;
      await db.insert(serverFilesTable).values({
        userId: req.session.userId!,
        serverId: id,
        filename: entry.entryName,
        filepath: path.join(dir, entry.entryName),
        filetype: ext,
      });
    }
  }

  const reqsFile = path.join(dir, "requirements.txt");
  let installOutput = "";
  if (fs.existsSync(reqsFile)) {
    try {
      installOutput = execSync(`pip install -r requirements.txt 2>&1`, {
        cwd: dir,
        timeout: 120000,
        encoding: "utf8",
      });
    } catch (err: unknown) {
      if (err && typeof err === "object" && "stdout" in err) {
        installOutput = (err as { stdout: string }).stdout || "Install failed";
      }
    }

    await db.insert(serverLogsTable).values({
      userId: req.session.userId!,
      serverId: id,
      action: "pip install -r requirements.txt",
      output: installOutput || "(no output)",
    });
  }

  res.json({ filesCount: entries.filter((e) => !e.isDirectory).length, installed: !!reqsFile });
});

export default router;
