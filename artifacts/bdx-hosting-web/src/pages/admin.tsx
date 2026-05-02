import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminGetUsers,
  useAdminGetServers,
  useAdminDeleteUser,
  useAdminSetPackage,
  useAdminUpdateServer,
  getAdminGetUsersQueryKey,
  getAdminGetServersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Users, Server, Trash2, ShieldAlert, Globe } from "lucide-react";
import { Input } from "@/components/ui/input";

function statusColor(status: string) {
  if (status === "running") return "text-green-400";
  if (status === "pending") return "text-yellow-400";
  return "text-zinc-400";
}

export default function Admin() {
  const qc = useQueryClient();

  const { data: users, isLoading: usersLoading } = useAdminGetUsers({
    query: { queryKey: getAdminGetUsersQueryKey() },
  });
  const { data: servers, isLoading: serversLoading } = useAdminGetServers({
    query: { queryKey: getAdminGetServersQueryKey() },
  });

  const deleteUser = useAdminDeleteUser({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getAdminGetUsersQueryKey() });
        qc.invalidateQueries({ queryKey: getAdminGetServersQueryKey() });
      },
    },
  });

  const setPackage = useAdminSetPackage({
    mutation: {
      onSuccess: () => qc.invalidateQueries({ queryKey: getAdminGetUsersQueryKey() }),
    },
  });

  const updateServer = useAdminUpdateServer({
    mutation: {
      onSuccess: () => qc.invalidateQueries({ queryKey: getAdminGetServersQueryKey() }),
    },
  });

  const [editingServer, setEditingServer] = useState<number | null>(null);
  const [domainInput, setDomainInput] = useState("");
  const [statusInput, setStatusInput] = useState<"pending" | "running" | "stopped">("running");

  function handleServerUpdate(id: number) {
    updateServer.mutate({ id, data: { status: statusInput, domain: domainInput || null } });
    setEditingServer(null);
  }

  return (
    <Layout requireAuth requireAdmin>
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold font-mono tracking-tight">ADMIN PANEL</h1>
            <p className="text-muted-foreground text-sm">Full control over users and servers.</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Users className="h-4 w-4" /> Users ({users?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : (
                <div className="space-y-2">
                  {users?.map((user) => (
                    <div key={user.id} className="border border-border rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-mono font-bold text-sm">{user.username}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                          <p className="text-xs font-mono text-muted-foreground">
                            Role: <span className={user.role === "admin" ? "text-primary" : "text-foreground"}>{user.role}</span>
                            &bull; Servers: {user.serverCount}
                            &bull; Package: {user.packageId ?? "None"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            className="text-xs font-mono bg-muted border border-border rounded px-2 py-1 text-foreground"
                            defaultValue={user.packageId ?? ""}
                            onChange={(e) => setPackage.mutate({ id: user.id, data: { packageId: e.target.value ? Number(e.target.value) : null } })}
                          >
                            <option value="">No Package</option>
                            <option value="1">Free</option>
                            <option value="2">Pro</option>
                            <option value="3">Business</option>
                          </select>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => {
                              if (confirm(`Delete user ${user.username}?`)) {
                                deleteUser.mutate({ id: user.id });
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Server className="h-4 w-4" /> All Servers ({servers?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {serversLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : (
                <div className="space-y-2">
                  {servers?.map((server) => (
                    <div key={server.id} className="border border-border rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-mono font-bold text-sm">{server.serverName}</p>
                          <p className="text-xs text-muted-foreground">
                            {server.username} &bull; Status: <span className={`font-bold ${statusColor(server.status)}`}>{server.status}</span>
                          </p>
                          {server.domain && <p className="text-xs font-mono text-primary">{server.domain}</p>}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="font-mono text-xs gap-1"
                          onClick={() => {
                            setEditingServer(editingServer === server.id ? null : server.id);
                            setDomainInput(server.domain ?? "");
                            setStatusInput(server.status as "pending" | "running" | "stopped");
                          }}
                        >
                          <Globe className="h-3 w-3" /> Edit
                        </Button>
                      </div>
                      {editingServer === server.id && (
                        <div className="mt-3 space-y-2 border-t border-border pt-3">
                          <div className="flex gap-2">
                            <select
                              className="text-xs font-mono bg-muted border border-border rounded px-2 py-1 text-foreground"
                              value={statusInput}
                              onChange={(e) => setStatusInput(e.target.value as "pending" | "running" | "stopped")}
                            >
                              <option value="pending">Pending</option>
                              <option value="running">Running</option>
                              <option value="stopped">Stopped</option>
                            </select>
                            <Input
                              value={domainInput}
                              onChange={(e) => setDomainInput(e.target.value)}
                              placeholder="mydomain.com"
                              className="font-mono text-xs h-8 flex-1"
                            />
                            <Button size="sm" className="font-mono text-xs h-8" onClick={() => handleServerUpdate(server.id)}>
                              Save
                            </Button>
                          </div>
                        </div>
                      )}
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
