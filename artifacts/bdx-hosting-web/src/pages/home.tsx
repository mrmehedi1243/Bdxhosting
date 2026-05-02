import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Server, Zap, Shield, HardDrive, Cpu, Network } from "lucide-react";
import { useGetPackages } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: packages, isLoading } = useGetPackages();

  return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-12">
        <div className="text-center space-y-6 max-w-3xl mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-sm font-mono mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            SYSTEMS OPERATIONAL
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter text-foreground font-sans">
            DEPLOY WITH <span className="text-primary">AUTHORITY.</span>
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Unapologetic web hosting for developers who demand control. Zip deploy your Python and HTML apps instantly. Pure performance. Zero drag-and-drop nonsense.
          </p>
          <div className="flex items-center justify-center gap-4 pt-4">
            <Link href="/register">
              <Button size="lg" className="h-12 px-8 font-mono text-lg uppercase font-bold tracking-wider">
                <Zap className="mr-2 h-5 w-5" /> Initialize Server
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg" className="h-12 px-8 font-mono text-lg uppercase font-bold tracking-wider">
                Access Panel
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-24">
          <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
            <CardHeader>
              <Server className="h-8 w-8 text-primary mb-2" />
              <CardTitle className="font-mono">Instant Deployment</CardTitle>
              <CardDescription>Upload a ZIP, we handle the rest.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Drop your code and dependencies. Our automated pipeline spins up your environment in seconds, not minutes.
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
            <CardHeader>
              <HardDrive className="h-8 w-8 text-primary mb-2" />
              <CardTitle className="font-mono">Persistent Storage</CardTitle>
              <CardDescription>Your data, uncompromised.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              High-speed NVMe storage standard across all plans. Read/write operations that keep up with your intensive workloads.
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
            <CardHeader>
              <Shield className="h-8 w-8 text-primary mb-2" />
              <CardTitle className="font-mono">Total Control</CardTitle>
              <CardDescription>Raw access to the environment.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Run commands, manage packages, view raw logs. We give you the keys to the kingdom. No artificial limits.
            </CardContent>
          </Card>
        </div>

        <div className="w-full max-w-5xl text-center mb-12">
          <h2 className="text-3xl font-bold font-sans tracking-tight mb-4">ALLOCATE RESOURCES</h2>
          <p className="text-muted-foreground font-mono mb-12">Select your hardware profile. For custom allocations, contact @proxaura on Telegram.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            {isLoading ? (
              <>
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="bg-card">
                    <CardHeader><Skeleton className="h-8 w-1/2" /><Skeleton className="h-4 w-1/3" /></CardHeader>
                    <CardContent><Skeleton className="h-32 w-full" /></CardContent>
                  </Card>
                ))}
              </>
            ) : (
              packages?.map((pkg) => (
                <Card key={pkg.id} className={`flex flex-col relative overflow-hidden transition-all hover:border-primary/50 ${pkg.name === 'Pro' ? 'border-primary ring-1 ring-primary/20 scale-105 shadow-xl shadow-primary/10 z-10' : 'bg-card/40'}`}>
                  {pkg.name === 'Pro' && (
                    <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 uppercase tracking-wider font-mono transform translate-x-4 translate-y-4 rotate-45">
                      RECOMMENDED
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="font-mono text-2xl uppercase tracking-wider text-primary">{pkg.name}</CardTitle>
                    <div className="mt-4 flex items-baseline text-4xl font-extrabold">
                      ${pkg.price}
                      <span className="ml-1 text-xl font-medium text-muted-foreground">/mo</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <ul className="space-y-4 font-mono text-sm text-muted-foreground">
                      <li className="flex items-center">
                        <HardDrive className="h-4 w-4 mr-3 text-primary" />
                        {pkg.storage} NVMe Storage
                      </li>
                      <li className="flex items-center">
                        <Cpu className="h-4 w-4 mr-3 text-primary" />
                        {pkg.ram} RAM
                      </li>
                      <li className="flex items-center">
                        <Network className="h-4 w-4 mr-3 text-primary" />
                        {pkg.bandwidth} Bandwidth
                      </li>
                      {pkg.features.map((feature, i) => (
                        <li key={i} className="flex items-center text-foreground">
                          <Zap className="h-4 w-4 mr-3 text-primary/70" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Link href="/register" className="w-full">
                      <Button variant={pkg.name === 'Pro' ? 'default' : 'outline'} className="w-full font-mono uppercase tracking-wider">
                        Select Profile
                      </Button>
                    </Link>
                  </CardFooter>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
