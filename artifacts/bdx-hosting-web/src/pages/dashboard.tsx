import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetServers,
  useGetStats,
  useDeleteServer,
  getGetServersQueryKey,
  getGetStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Server, Plus, Trash2, Activity, Users, Play, Clock } from "lucide-react";

function statusColor(status: string) {
  if (status === "running") return "bg-green-500/20 text-green-400 border-green-500/30";
  if (status === "pending") return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
  return "bg-zinc-500/20 text-zinc-400 border-zinc-500/30";
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const { data: servers, isLoading: serversLoading } = useGetServers({
    query: { queryKey: getGetServersQueryKey() },
  });
  const { data: stats, isLoading: statsLoading } = useGetStats({
    query: { queryKey: getGetStatsQueryKey() },
  });

  const deleteServer = useDeleteServer({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetServersQueryKey() });
        qc.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      },
    },
  });

  return (
    <Layout requireAuth>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-mono">CONTROL PANEL</h1>
            <p className="text-muted-foreground mt-1 text-sm">Your hosting infrastructure at a glance.</p>
          </div>
          <Link href="/servers/new">
            <Button className="font-mono font-bold tracking-wider uppercase gap-2">
              <Plus className="h-4 w-4" /> New Server
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Users", icon: Users, value: stats?.totalUsers, loading: statsLoading },
            { label: "Total Servers", icon: Server, value: stats?.totalServers, loading: statsLoading },
            { label: "Running", icon: Activity, value: stats?.runningServers, loading: statsLoading },
            { label: "Pending", icon: Clock, value: stats?.pendingServers, loading: statsLoading },
          ].map(({ label, icon: Icon, value, loading }) => (
            <Card key={label} className="border-border bg-card">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {loading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <p className="text-3xl font-bold font-mono text-primary">{value ?? 0}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div>
          <h2 className="text-lg font-bold font-mono mb-4 uppercase tracking-wider text-muted-foreground">
            Your Servers
          </h2>
          {serversLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 w-full rounded-lg" />
              ))}
            </div>
          ) : !servers || servers.length === 0 ? (
            <div className="border border-dashed border-border rounded-lg p-12 text-center">
              <Server className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground font-mono text-sm">No servers yet. Deploy your first one.</p>
              <Link href="/servers/new">
                <Button variant="outline" className="mt-4 font-mono" size="sm">
                  <Plus className="h-4 w-4 mr-2" /> Create Server
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {servers.map((server) => (
                <div
                  key={server.id}
                  className="border border-border bg-card rounded-lg p-4 flex items-center justify-between hover:border-primary/30 transition-colors cursor-pointer"
                  onClick={() => setLocation(`/servers/${server.id}`)}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center">
                      <Server className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold font-mono">{server.serverName}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {server.domain ?? "No domain assigned"} &bull; Created {new Date(server.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-mono font-bold px-2 py-1 rounded border ${statusColor(server.status)}`}>
                      <Play className="inline h-3 w-3 mr-1" />
                      {server.status.toUpperCase()}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm("Delete this server?")) deleteServer.mutate({ id: server.id });
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
