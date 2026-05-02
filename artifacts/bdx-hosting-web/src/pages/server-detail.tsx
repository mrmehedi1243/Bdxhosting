import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetServer,
  useSetMainFile,
  useRunCommand,
  useInstallPackages,
  getGetServerQueryKey,
  getGetServerFilesQueryKey,
  getGetServerLogsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useState, useRef } from "react";
import { Upload, Terminal, Package, File, Clock, ChevronLeft, Play, CheckCircle } from "lucide-react";

function statusColor(status: string) {
  if (status === "running") return "text-green-400";
  if (status === "pending") return "text-yellow-400";
  return "text-zinc-400";
}

export default function ServerDetail() {
  const { id } = useParams<{ id: string }>();
  const serverId = Number(id);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const { data: server, isLoading } = useGetServer(serverId, {
    query: { queryKey: getGetServerQueryKey(serverId), enabled: !!serverId },
  });

  const setMain = useSetMainFile({
    mutation: {
      onSuccess: () => qc.invalidateQueries({ queryKey: getGetServerQueryKey(serverId) }),
    },
  });

  const runCmd = useRunCommand({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetServerQueryKey(serverId) });
        qc.invalidateQueries({ queryKey: getGetServerLogsQueryKey(serverId) });
        setCommandOutput("");
      },
    },
  });

  const installPkgs = useInstallPackages({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetServerLogsQueryKey(serverId) });
        qc.invalidateQueries({ queryKey: getGetServerQueryKey(serverId) });
        setPackageOutput("");
      },
    },
  });

  const [command, setCommand] = useState("");
  const [commandOutput, setCommandOutput] = useState("");
  const [packages, setPackages] = useState("");
  const [packageOutput, setPackageOutput] = useState("");
  const [mainFile, setMainFileInput] = useState("");
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadStatus(null);
    const form = new FormData();
    form.append("zipfile", file);
    try {
      const res = await fetch(`/api/servers/${serverId}/upload`, {
        method: "POST",
        body: form,
        credentials: "include",
      });
      const data = (await res.json()) as { filesCount?: number; installed?: boolean; error?: string };
      if (res.ok) {
        setUploadStatus(`Uploaded ${data.filesCount} files${data.installed ? " — requirements.txt installed" : ""}`);
        qc.invalidateQueries({ queryKey: getGetServerQueryKey(serverId) });
        qc.invalidateQueries({ queryKey: getGetServerFilesQueryKey(serverId) });
      } else {
        setUploadStatus(`Error: ${data.error ?? "Upload failed"}`);
      }
    } catch {
      setUploadStatus("Upload failed — network error");
    } finally {
      setUploading(false);
    }
  }

  async function handleRunCommand(e: React.FormEvent) {
    e.preventDefault();
    if (!command.trim()) return;
    const result = await runCmd.mutateAsync({ id: serverId, data: { command: command.trim() } });
    setCommandOutput(result.output);
    setCommand("");
  }

  async function handleInstall(e: React.FormEvent) {
    e.preventDefault();
    if (!packages.trim()) return;
    const result = await installPkgs.mutateAsync({ id: serverId, data: { packages: packages.trim() } });
    setPackageOutput(result.output);
    setPackages("");
  }

  function handleSetMain(e: React.FormEvent) {
    e.preventDefault();
    if (!mainFile.trim()) return;
    setMain.mutate({ id: serverId, data: { mainFile: mainFile.trim() } });
    setMainFileInput("");
  }

  if (isLoading) {
    return (
      <Layout requireAuth>
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-48 w-full" />
        </div>
      </Layout>
    );
  }

  if (!server) {
    return (
      <Layout requireAuth>
        <div className="text-center py-24">
          <p className="text-muted-foreground font-mono">Server not found.</p>
          <Button variant="outline" className="mt-4" onClick={() => setLocation("/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout requireAuth>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/dashboard")} className="gap-2 text-muted-foreground">
            <ChevronLeft className="h-4 w-4" /> Dashboard
          </Button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold font-mono tracking-tight">{server.serverName}</h1>
            <p className="text-sm font-mono mt-1">
              Status: <span className={`font-bold ${statusColor(server.status)}`}>{server.status.toUpperCase()}</span>
              {server.domain && <span className="text-muted-foreground ml-4">{server.domain}</span>}
              {server.mainFile && <span className="text-muted-foreground ml-4">Main: {server.mainFile}</span>}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Upload className="h-4 w-4" /> Upload ZIP
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">Upload a ZIP file with your Python or HTML project. requirements.txt is auto-installed.</p>
              <input ref={fileRef} type="file" accept=".zip" className="hidden" onChange={handleUpload} />
              <Button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                variant="outline"
                className="w-full font-mono gap-2"
              >
                <Upload className="h-4 w-4" />
                {uploading ? "Uploading..." : "Choose ZIP File"}
              </Button>
              {uploadStatus && (
                <p className={`text-xs font-mono px-3 py-2 rounded border ${uploadStatus.startsWith("Error") ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-green-500/30 bg-green-500/10 text-green-400"}`}>
                  <CheckCircle className="inline h-3 w-3 mr-1" />
                  {uploadStatus}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Play className="h-4 w-4" /> Set Main File
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSetMain} className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="font-mono text-xs uppercase tracking-widest">Main File</Label>
                  <Input
                    value={mainFile}
                    onChange={(e) => setMainFileInput(e.target.value)}
                    placeholder="app.py or index.html"
                    className="font-mono text-sm"
                  />
                </div>
                <Button type="submit" disabled={setMain.isPending} className="w-full font-mono" size="sm">
                  {setMain.isPending ? "Saving..." : "Set Main File"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Terminal className="h-4 w-4" /> Run Command
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleRunCommand} className="flex gap-2">
                <Input
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  placeholder="python app.py --check"
                  className="font-mono text-sm flex-1"
                />
                <Button type="submit" disabled={runCmd.isPending} size="sm" className="font-mono">
                  {runCmd.isPending ? "..." : "Run"}
                </Button>
              </form>
              {commandOutput && (
                <pre className="text-xs font-mono bg-zinc-950 border border-border rounded p-3 max-h-40 overflow-auto text-green-300 whitespace-pre-wrap">
                  {commandOutput}
                </pre>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Package className="h-4 w-4" /> Install Packages
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleInstall} className="flex gap-2">
                <Input
                  value={packages}
                  onChange={(e) => setPackages(e.target.value)}
                  placeholder="flask requests numpy"
                  className="font-mono text-sm flex-1"
                />
                <Button type="submit" disabled={installPkgs.isPending} size="sm" className="font-mono">
                  {installPkgs.isPending ? "..." : "Install"}
                </Button>
              </form>
              {packageOutput && (
                <pre className="text-xs font-mono bg-zinc-950 border border-border rounded p-3 max-h-40 overflow-auto text-green-300 whitespace-pre-wrap">
                  {packageOutput}
                </pre>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <File className="h-4 w-4" /> Uploaded Files ({server.files?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!server.files || server.files.length === 0 ? (
                <p className="text-muted-foreground text-sm font-mono text-center py-4">No files uploaded yet.</p>
              ) : (
                <div className="space-y-1 max-h-48 overflow-auto">
                  {server.files.map((f) => (
                    <div key={f.id} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50 transition-colors">
                      <span className="font-mono text-xs text-foreground">{f.filename}</span>
                      <span className="font-mono text-xs text-muted-foreground">{f.filetype ?? "—"}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4" /> Command Logs ({server.logs?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!server.logs || server.logs.length === 0 ? (
                <p className="text-muted-foreground text-sm font-mono text-center py-4">No commands run yet.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-auto">
                  {server.logs.slice(0, 10).map((log) => (
                    <div key={log.id} className="border border-border rounded p-2 bg-zinc-950/50">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-xs text-primary font-bold">$ {log.action}</span>
                        <span className="text-xs text-muted-foreground font-mono">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <pre className="text-xs text-green-300 font-mono truncate">{log.output.slice(0, 120)}</pre>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
