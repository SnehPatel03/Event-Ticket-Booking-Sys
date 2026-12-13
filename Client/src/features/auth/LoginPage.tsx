import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";

import { apiClient } from "../../api/client";
import { Button } from "../../components/ui/VxButton";
import { Input } from "../../components/ui/VxInput";
import { Label } from "../../components/ui/VxLabel";
import { Toast } from "../../components/ui/Toast";
import { useAuthStore } from "../../store/auth";

import { AuthLayout } from "./AuthLayout";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginInput = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);
  const [toast, setToast] = useState("");
  const [submitError, setSubmitError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(input: LoginInput) {
    setSubmitError("");
    try {
      const result = await apiClient.auth.login(input);
      setSession(result);
      setToast("Welcome back!");
      const from = location.state?.from;
      const pathname = from?.pathname;
      const redirect = new URLSearchParams(location.search).get("redirect");
      const destination =
        typeof pathname === "string" && pathname.startsWith("/") && !pathname.startsWith("//")
          ? `${pathname}${from.search ?? ""}${from.hash ?? ""}`
          : typeof redirect === "string" && redirect.startsWith("/") && !redirect.startsWith("//")
            ? redirect
            : "/events";
      window.setTimeout(() => navigate(destination, { replace: true }), 300);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to sign in. Try again.",
      );
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to pick your next seat."
    >
      <form className="flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
        {submitError && (
          <p role="alert" className="border-2 border-danger bg-danger/10 px-3 py-2 text-sm font-medium text-ink">
            {submitError}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
          {errors.email && (
            <span id="login-email-error" className="text-sm font-medium text-danger">
              {errors.email.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="login-password">Password</Label>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "login-password-error" : undefined}
            {...register("password")}
          />
          {errors.password && (
            <span id="login-password-error" className="text-sm font-medium text-danger">
              {errors.password.message}
            </span>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Button>

        <p className="text-center text-sm leading-relaxed text-ink/70">
          New to VenuX?{" "}
          <Link className="font-bold text-ink underline decoration-2 underline-offset-4" to="/register">
            Create an account
          </Link>
        </p>
      </form>
      <section aria-label="Recruiter demo accounts" className="mt-6 border-2 border-ink bg-primary/15 p-3 text-xs text-ink">
        <h2 className="font-bold uppercase tracking-wide">Recruiter demo access</h2>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Admin</dt>
            <dd className="font-mono">demo.admin@venux.test</dd>
            <dd className="font-mono">VenuXAdminDemo!2030</dd>
          </div>
          <div>
            <dt className="font-semibold">Attendee</dt>
            <dd className="font-mono">demo.user@venux.test</dd>
            <dd className="font-mono">VenuXUserDemo!2030</dd>
          </div>
        </dl>
      </section>
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </AuthLayout>
  );
}
