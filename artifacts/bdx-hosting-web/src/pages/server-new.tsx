import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateServer, getGetServersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useState } from "react";
import { Server, ArrowRight } from "lucide-react";

export default function ServerNew() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [serverName, setServerName] = useState("");
  const [error, setError] = useState("");

  const createServer = useCreateServer({
    mutation: {
      onSuccess: (server) => {
        qc.invalidateQueries({ queryKey: getGetServersQueryKey() });
        setLocation(`/servers/${server.id}`);
      },
      onError: (err: unknown) => {
        const e = err as { response?: { data?: { error?: string } } };
        setError(e?.response?.data?.error ?? "Failed to create server");
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!serverName.trim()) {
      setError("Server name is required");
      return;
    }
    createServer.mutate({ data: { serverName: serverName.trim() } });
  }

  return (
    <Layout requireAuth>
      <div className="max-w-lg mx-auto mt-16">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-12 w-12 rounded bg-primary/10 flex items-center justify-center">
            <Server className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-mono tracking-tight">INITIALIZE SERVER</h1>
            <p className="text-muted-foreground text-sm">Deploy a new hosting environment.</p>
          </div>
        </div>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground">Server Configuration</CardTitle>
            <CardDescription>Choose a name for your new server instance.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="serverName" className="font-mono text-xs uppercase tracking-widest">
                  Server Name
                </Label>
                <Input
                  id="serverName"
                  value={serverName}
                  onChange={(e) => setServerName(e.target.value)}
                  placeholder="my-app"
                  className="font-mono"
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">Only letters, numbers, and hyphens. No spaces.</p>
              </div>
              {error && (
                <p className="text-sm text-destructive font-mono border border-destructive/30 rounded px-3 py-2 bg-destructive/10">
                  {error}
                </p>
              )}
              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setLocation("/dashboard")} className="flex-1 font-mono">
                  Cancel
                </Button>
                <Button type="submit" disabled={createServer.isPending} className="flex-1 font-mono font-bold gap-2">
                  {createServer.isPending ? "Creating..." : <>Create Server <ArrowRight className="h-4 w-4" /></>}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
