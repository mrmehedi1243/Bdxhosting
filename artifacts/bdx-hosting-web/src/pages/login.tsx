import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useLogin } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { Server, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useLogin({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Access granted",
          description: "Authenticating to terminal...",
        });
        setLocation("/dashboard");
      },
      onError: (error) => {
        toast({
          title: "Access denied",
          description: error.error || "Invalid credentials",
          variant: "destructive",
        });
      }
    }
  });

  const onSubmit = (data: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ data });
  };

  return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center mb-8">
            <div className="h-16 w-16 bg-primary/10 rounded-xl flex items-center justify-center mb-4 border border-primary/20">
              <Server className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold font-sans tracking-tight">TERMINAL ACCESS</h1>
            <p className="text-muted-foreground font-mono text-sm mt-2">Identify yourself to access the control panel.</p>
          </div>

          <Card className="border-border bg-card/40 backdrop-blur-xl shadow-2xl">
            <CardContent className="pt-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Email Identifier</FormLabel>
                        <FormControl>
                          <Input placeholder="admin@domain.com" className="font-mono bg-background/50 border-border" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Access Code</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="••••••••" className="font-mono bg-background/50 border-border" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full font-mono uppercase tracking-wider font-bold" disabled={loginMutation.isPending}>
                    {loginMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Authenticate
                  </Button>
                </form>
              </Form>
            </CardContent>
            <CardFooter className="flex justify-center border-t border-border/50 py-4 bg-muted/20">
              <p className="text-sm text-muted-foreground font-mono">
                No access? <Link href="/register" className="text-primary hover:underline">Request initialization</Link>
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
