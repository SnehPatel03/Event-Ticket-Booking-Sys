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

const registerSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterInput = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);
  const [toast, setToast] = useState("");
  const [submitError, setSubmitError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(input: RegisterInput) {
    setSubmitError("");
    try {
      const result = await apiClient.auth.register(input);
      setSession(result);
      setToast("Account created!");
      const from = location.state?.from;
      const pathname = from?.pathname;
      const destination =
        typeof pathname === "string" && pathname.startsWith("/") && !pathname.startsWith("//")
          ? `${pathname}${from.search ?? ""}${from.hash ?? ""}`
          : "/events";
      window.setTimeout(() => navigate(destination, { replace: true }), 300);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to create your account. Try again.",
      );
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="A few details, then you’re ready to book."
    >
      <form className="flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
        {submitError && (
          <p role="alert" className="border-2 border-danger bg-danger/10 px-3 py-2 text-sm font-medium text-ink">
            {submitError}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor="register-email">Email</Label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            {...register("email")}
          />
          {errors.email && (
            <span id="register-email-error" className="text-sm font-medium text-danger">
              {errors.email.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="register-password">Password</Label>
          <Input
            id="register-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "register-password-error" : undefined}
            {...register("password")}
          />
          {errors.password && (
            <span id="register-password-error" className="text-sm font-medium text-danger">
              {errors.password.message}
            </span>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>

        <p className="text-center text-sm leading-relaxed text-ink/70">
          Already have an account?{" "}
          <Link className="font-bold text-ink underline decoration-2 underline-offset-4" to="/login">
            Sign in
          </Link>
        </p>
      </form>
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </AuthLayout>
  );
}
