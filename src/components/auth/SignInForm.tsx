"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getGoogleAuthErrorMessage } from "@/lib/google-oauth.mjs";
import { GoogleSignInButton } from "./GoogleSignInButton";
import {
  authAlertVariants,
  authButtonMotion,
  authContainerVariants,
  authFieldVariants,
} from "./auth-motion";

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoRole, setDemoRole] = useState<"admin" | "volunteer" | "donor" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const message = getGoogleAuthErrorMessage(window.location.search);
    if (message) {
      const timeout = window.setTimeout(() => setErrorMessage(message), 0);
      toast.error(message);
      window.history.replaceState(null, "", window.location.pathname);
      return () => window.clearTimeout(timeout);
    }
  }, []);

  const handleDemoLogin = async (role: "admin" | "volunteer" | "donor") => {
    if (demoRole || isSubmitting) return;
    setDemoRole(role);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Demo login failed. Please check the demo account setup.");
      toast.success("Signed in successfully");
      router.push(role === "admin" ? "/admin/dashboard" : "/dashboard");
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to connect to the server.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setDemoRole(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage("Please enter both your email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe,
      });

      if (error) {
        const msg =
          error.message || "Invalid email or password. Please try again.";
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      toast.success("Signed in successfully");
      const returnTo = new URLSearchParams(window.location.search).get("returnTo");
      router.push(returnTo && /^\/donation-requests\/[a-f\d]{24}$/i.test(returnTo) ? returnTo : "/");
      router.refresh();
    } catch {
      const msg = "Unable to connect to the server. Please try again.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section className="flex flex-1 items-center justify-center bg-white px-6 py-10 sm:px-10 lg:col-span-7 lg:px-16">
        <motion.div
          variants={authContainerVariants}
          initial="hidden"
          animate="visible"
          className="w-full max-w-md"
        >
          <motion.div variants={authFieldVariants}>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Sign in to RedLink
            </h2>
            <p className="mt-2 text-sm text-[#475569]">
              Welcome back! Please enter your details.
            </p>
          </motion.div>

          <AnimatePresence mode="wait">
            {errorMessage && (
              <motion.div
                key="signin-error"
                variants={authAlertVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                role="alert"
                className="mt-6 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
              >
                {errorMessage}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            {/* Email Field */}
            <motion.div variants={authFieldVariants}>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Email
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-md border border-[#E2E8F0] bg-white pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-150 focus:border-[#DC2626] focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20"
                />
              </div>
            </motion.div>

            {/* Password Field */}
            <motion.div variants={authFieldVariants}>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-md border border-[#E2E8F0] bg-white pl-10 pr-11 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all duration-150 focus:border-[#DC2626] focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </motion.div>

            {/* Remember Me & Forgot Password */}
            <motion.div
              variants={authFieldVariants}
              className="flex items-center justify-between gap-4"
            >
              <label
                htmlFor="remember-me"
                className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#475569] select-none"
              >
                <input
                  id="remember-me"
                  name="rememberMe"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E2E8F0] text-[#DC2626] accent-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/25"
                />
                Remember me
              </label>

              <span
                className="text-sm font-medium text-[#DC2626] hover:text-[#B91C1C] cursor-pointer"
                title="Password reset is not enabled yet"
              >
                Forgot password?
              </span>
            </motion.div>

            {/* Submit Button */}
            <motion.div variants={authFieldVariants}>
              <motion.button
                type="submit"
                disabled={isSubmitting || demoRole !== null}
                whileHover={
                  isSubmitting ? undefined : authButtonMotion.whileHover
                }
                whileTap={isSubmitting ? undefined : authButtonMotion.whileTap}
                transition={authButtonMotion.transition}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#DC2626] px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isSubmitting ? (
                    <motion.span
                      key="loading"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="inline-flex items-center gap-2"
                    >
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Signing In...
                    </motion.span>
                  ) : (
                    <motion.span
                      key="idle"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                    >
                      Sign In
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </motion.div>
          </form>

          <div className="mt-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[#E2E8F0]" />
            <span className="text-xs font-medium uppercase tracking-wide text-[#94A3B8]">or</span>
            <span className="h-px flex-1 bg-[#E2E8F0]" />
          </div>
          <GoogleSignInButton
            page="login"
            disabled={isSubmitting || demoRole !== null}
            onError={(message) => {
              setErrorMessage(message);
              toast.error(message);
            }}
          />

          {process.env.NODE_ENV === "development" && (
            <div className="mt-6 border-t border-[#E2E8F0] pt-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#64748B]">Development demo login</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(["admin", "volunteer", "donor"] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    disabled={isSubmitting || demoRole !== null}
                    onClick={() => void handleDemoLogin(role)}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 text-sm font-semibold text-[#B91C1C] capitalize transition-colors hover:bg-[#FEE2E2] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {demoRole === role && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    {demoRole === role ? "Signing in…" : `Login as ${role}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Sign Up Link */}
          <motion.p
            variants={authFieldVariants}
            className="mt-7 text-center text-sm text-[#475569]"
          >
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#DC2626] transition-colors hover:text-[#B91C1C] focus-visible:outline-none focus-visible:underline"
            >
              Sign Up
            </Link>
          </motion.p>
        </motion.div>
      </section>
    </MotionConfig>
  );
}
