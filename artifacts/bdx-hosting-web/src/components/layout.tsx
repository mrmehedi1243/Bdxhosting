import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Server, Activity, LogOut, ShieldAlert } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface LayoutProps {
  children: ReactNode;
  requireAuth?: boolean;
  requireAdmin?: boolean;
}

export function Layout({ children, requireAuth = false, requireAdmin = false }: LayoutProps) {
  const [, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetMe({
    query: {
      retry: false,
    }
  });
  
  const logout = useLogout({
    mutation: {
      onSuccess: () => {
        setLocation("/login");
      }
    }
  });

  if (requireAuth && isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  if (requireAuth && (isError || !user)) {
    setLocation("/login");
    return null;
  }

  if (requireAdmin && user?.role !== "admin") {
    setLocation("/dashboard");
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <header className="h-16 border-b bg-card border-border flex items-center justify-between px-6">
        <div className="flex items-center gap-6">
          <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2 text-primary font-bold text-xl tracking-tight">
            <Server className="h-6 w-6" />
            <span>BDX</span>
          </Link>
          {user && (
            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link href="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">Dashboard</Link>
              {user.role === "admin" && (
                <Link href="/admin" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                  <ShieldAlert className="h-4 w-4" /> Admin
                </Link>
              )}
            </nav>
          )}
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <div className="text-sm">
                <span className="text-muted-foreground">User:</span> <span className="font-mono text-xs bg-muted px-2 py-1 rounded">{user.username}</span>
              </div>
              <Button variant="outline" size="sm" onClick={() => logout.mutate()}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">Login</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Deploy Now</Button>
              </Link>
            </>
          )}
        </div>
      </header>
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
