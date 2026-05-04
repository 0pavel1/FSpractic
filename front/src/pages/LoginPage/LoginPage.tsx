import { useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@/shared/ui";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/useAuth";
import { useQuery } from "@tanstack/react-query";
import { getAdvice } from "@/shared/api";
import { Helmet } from "react-helmet-async";
import { Quote } from "lucide-react";

export const LoginPage = () => {
  const [email, setEmail] = useState("pavel@example.com");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const { data: advice, isLoading: isAdviceLoading } = useQuery({
    queryKey: ["advice"],
    queryFn: getAdvice,
    staleTime: Infinity, // Advice doesn't change often
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login({ email, password });
      navigate("/");
    } catch {
      setError("Failed to login. Please check your credentials.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-stone-100 p-4">
      <Helmet>
        <title>Login | AI Meeting Assistant</title>
        <meta
          name="description"
          content="Sign in to your AI Meeting Assistant account to manage your transcriptions and analysis."
        />
      </Helmet>

      <Card className="w-full max-w-sm">
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle className="text-2xl">Login</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Signing In..." : "Sign In"}
            </Button>
            <div className="mt-4 text-center text-sm">
              Don&apos;t have an account?{" "}
              <Link to="/signup" className="underline">
                Sign up
              </Link>
            </div>
          </CardContent>
        </form>
      </Card>

      {/* External API Data Display */}
      <div className="mt-8 max-w-sm w-full animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <div className="bg-white/50 backdrop-blur-sm p-4 rounded-lg border border-stone-200 shadow-sm">
          <div className="flex items-start gap-3">
            <Quote className="w-5 h-5 text-primary shrink-0 mt-1" />
            <div>
              <p className="text-sm font-medium text-stone-600 mb-1 italic leading-relaxed">
                {isAdviceLoading
                  ? "Fetching an icebreaker..."
                  : `"${advice?.text}"`}
              </p>
              {!isAdviceLoading && (
                <p className="text-[10px] text-stone-400 uppercase tracking-wider font-semibold">
                  Source: {advice?.source}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
