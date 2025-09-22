import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("hr@company.com");
  const [password, setPassword] = useState("HR123!");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const from = location.state?.from?.pathname || "/dashboard";

  useEffect(() => {
    console.log('Login useEffect - isAuthenticated:', isAuthenticated, 'loading:', loading);
    if (isAuthenticated && !loading) {
      console.log('Navigating to:', from);
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, loading, navigate, from]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    
    try {
      console.log('Attempting login with:', email);
      await login(email, password);
      console.log('Login successful');
      // Navigation will be handled by useEffect
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
          <CardDescription>Enter your credentials to access your dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert className="mb-4 border-destructive">
              <AlertDescription className="text-destructive">{error}</AlertDescription>
            </Alert>
          )}
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Login"
              )}
            </Button>
            <div className="text-center">
              <a href="#" className="text-sm text-primary hover:underline">
                Forgot password?
              </a>
            </div>
          </form>
          
          <div className="mt-8 pt-6 border-t">
            <p className="text-sm text-muted-foreground text-center mb-4">
              Demo Users (click to use):
            </p>
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Admin:</span>
                <button 
                  type="button"
                  className="font-mono hover:text-primary cursor-pointer"
                  onClick={() => {setEmail("admin@company.com"); setPassword("Admin123!")}}
                >
                  admin@company.com / Admin123!
                </button>
              </div>
              <div className="flex justify-between">
                <span>HR Manager:</span>
                <button 
                  type="button"
                  className="font-mono hover:text-primary cursor-pointer"
                  onClick={() => {setEmail("hr@company.com"); setPassword("HR123!")}}
                >
                  hr@company.com / HR123!
                </button>
              </div>
              <div className="flex justify-between">
                <span>Employee:</span>
                <button 
                  type="button"
                  className="font-mono hover:text-primary cursor-pointer"
                  onClick={() => {setEmail("employee@company.com"); setPassword("Emp123!")}}
                >
                  employee@company.com / Emp123!
                </button>
              </div>
            </div>
          </div>
          
          <div className="mt-6 text-center">
            <p className="text-xs text-muted-foreground">
              Agentic AI-powered Employee Satisfaction Survey Platform
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}