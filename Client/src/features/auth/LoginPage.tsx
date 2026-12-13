import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";

import { apiClient } from "../../api/client";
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
      window.setTimeout(() => navigate("/events"), 300);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to sign in. Try again.",
      );
    }
  }

  return (
    <AuthLayout>
      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
        {submitError && (
          <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200">
            {submitError}
          </p>
        )}
        <label className="block text-sm text-slate-300">
          Email
          <input
            type="email"
            className="mt-2 w-full rounded-lg border border-white/10 bg-navy-950 px-3 py-3 text-white"
            {...register("email")}
          />
          {errors.email && (
            <span className="mt-1 block text-sm text-red-300">
              {errors.email.message}
            </span>
          )}
        </label>

        <label className="block text-sm text-slate-300">
          Password
          <input
            type="password"
            className="mt-2 w-full rounded-lg border border-white/10 bg-navy-950 px-3 py-3 text-white"
            {...register("password")}
          />
          {errors.password && (
            <span className="mt-1 block text-sm text-red-300">
              {errors.password.message}
            </span>
          )}
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-amber-400 px-4 py-3 font-bold text-navy-950 disabled:opacity-60"
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>

        <p className="text-center text-sm text-slate-400">
          New to VenuX?{" "}
          <Link className="text-teal-300" to="/register">
            Create an account
          </Link>
        </p>
      </form>
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </AuthLayout>
  );
}
