"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Upload,
  User,
  X,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { signUpWithEmail } from "@/lib/fetching/auth/auth";
import { getGoogleAuthErrorMessage } from "@/lib/google-oauth.mjs";
import { uploadAvatarToImageBB, validateAvatarFile } from "@/lib/fetching/users/avatar";
import { BLOOD_GROUPS, DISTRICTS, DISTRICT_UPAZILAS } from "@/lib/locations";
import {
  authAlertVariants,
  authButtonMotion,
  authContainerVariants,
  authFieldVariants,
} from "./auth-motion";
import { GoogleSignInButton } from "./GoogleSignInButton";

const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters"),
    email: z.string().trim().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Za-z]/, "Password must include at least one letter")
      .regex(/[0-9]/, "Password must include at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    bloodGroup: z.enum(BLOOD_GROUPS, {
      error: "Please select your blood group",
    }),
    district: z.string().min(1, "Please select your district"),
    upazila: z.string().min(1, "Please select your upazila"),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "You must accept the Terms and Conditions",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignUpFormValues = z.infer<typeof signUpSchema>;

export function SignUpForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const message = getGoogleAuthErrorMessage(window.location.search);
    if (message) {
      const timeout = window.setTimeout(() => setServerError(message), 0);
      toast.error(message);
      window.history.replaceState(null, "", window.location.pathname);
      return () => window.clearTimeout(timeout);
    }
  }, []);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      district: "",
      upazila: "",
      acceptTerms: false,
    },
  });

  const selectedDistrict = useWatch({ control, name: "district" });
  const availableUpazilas = selectedDistrict
    ? (DISTRICT_UPAZILAS[selectedDistrict] ?? [])
    : [];

  const handleDistrictChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const nextDistrict = e.target.value;
    setValue("district", nextDistrict, { shouldValidate: true });
    setValue("upazila", "", { shouldValidate: false });
  };

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setServerError(validationError);
      e.target.value = "";
      return;
    }

    setServerError(null);
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values: SignUpFormValues) => {
    setServerError(null);
    try {
      const hostedAvatarUrl = avatarFile
        ? await uploadAvatarToImageBB(avatarFile)
        : "";
      const payload = {
        name: values.name,
        email: values.email,
        password: values.password,
        bloodGroup: values.bloodGroup,
        district: values.district,
        upazila: values.upazila,
        image: hostedAvatarUrl,
      };

      const { error } = await signUpWithEmail(payload);

      if (error) {
        const msg =
          error.message ||
          error.statusText ||
          (error.code ? `Registration failed (${error.code})` : null) ||
          "Unable to create account. Please try again.";
        setServerError(msg);
        toast.error(msg);
        return;
      }

      toast.success("Account created successfully");
      setIsSuccess(true);
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1200);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Unable to create your account. Please try again.";
      setServerError(msg);
      toast.error(msg);
    }
  };

  const inputClass = (hasError: boolean) =>
    `h-10 w-full rounded-md border bg-white text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors duration-150 focus:outline-none focus:ring-2 ${
      hasError
        ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20"
        : "border-[#E2E8F0] focus:border-[#DC2626] focus:ring-[#DC2626]/20"
    }`;

  return (
    <MotionConfig reducedMotion="user">
      <section className="flex flex-1 items-center justify-center bg-white px-6 py-10 sm:px-10 lg:col-span-7 lg:px-14">
        <div className="w-full max-w-lg">
          <AnimatePresence mode="wait">
            {isSuccess ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-6 py-14 text-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                    delay: 0.1,
                  }}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D1FAE5] text-[#059669]"
                >
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </motion.div>
                <h2 className="mt-5 text-2xl font-bold text-[#0F172A]">
                  Account Created
                </h2>
                <p className="mt-2 max-w-sm text-sm text-[#475569]">
                  Welcome to RedLink. Redirecting you to your dashboard...
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                variants={authContainerVariants}
                initial="hidden"
                animate="visible"
              >
                <motion.div variants={authFieldVariants}>
                  <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                    Create Your Account
                  </h2>
                  <p className="mt-2 text-sm text-[#475569]">
                    Join RedLink and become part of something meaningful.
                  </p>
                </motion.div>

                <AnimatePresence mode="wait">
                  {serverError && (
                    <motion.div
                      key="signup-error"
                      variants={authAlertVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      role="alert"
                      className="mt-5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
                    >
                      {serverError}
                    </motion.div>
                  )}
                </AnimatePresence>

                <form
                  onSubmit={handleSubmit(onSubmit)}
                  className="mt-6 space-y-4"
                  noValidate
                >
                  {/* Full Name & Email */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <motion.div variants={authFieldVariants}>
                      <label
                        htmlFor="name"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        Full Name
                      </label>
                      <div className="relative mt-1.5">
                        <User
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                          aria-hidden="true"
                        />
                        <input
                          id="name"
                          type="text"
                          autoComplete="name"
                          placeholder="Rahim Uddin"
                          {...register("name")}
                          className={`${inputClass(!!errors.name)} pl-9 pr-3`}
                        />
                      </div>
                      {errors.name && (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {errors.name.message}
                        </p>
                      )}
                    </motion.div>

                    <motion.div variants={authFieldVariants}>
                      <label
                        htmlFor="email"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        Email Address
                      </label>
                      <div className="relative mt-1.5">
                        <Mail
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                          aria-hidden="true"
                        />
                        <input
                          id="email"
                          type="email"
                          autoComplete="email"
                          placeholder="you@example.com"
                          {...register("email")}
                          className={`${inputClass(!!errors.email)} pl-9 pr-3`}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {errors.email.message}
                        </p>
                      )}
                    </motion.div>
                  </div>

                  {/* Password & Confirm Password */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <motion.div variants={authFieldVariants}>
                      <label
                        htmlFor="password"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        Password
                      </label>
                      <div className="relative mt-1.5">
                        <Lock
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                          aria-hidden="true"
                        />
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Min 8 chars, letters & numbers"
                          {...register("password")}
                          className={`${inputClass(!!errors.password)} pl-9 pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {errors.password ? (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {errors.password.message}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-[#64748B]">
                          At least 8 characters with a letter and a number.
                        </p>
                      )}
                    </motion.div>

                    <motion.div variants={authFieldVariants}>
                      <label
                        htmlFor="confirmPassword"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        Confirm Password
                      </label>
                      <div className="relative mt-1.5">
                        <Lock
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                          aria-hidden="true"
                        />
                        <input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Re-enter password"
                          {...register("confirmPassword")}
                          className={`${inputClass(
                            !!errors.confirmPassword,
                          )} pl-9 pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword((prev) => !prev)
                          }
                          aria-label={
                            showConfirmPassword
                              ? "Hide confirm password"
                              : "Show confirm password"
                          }
                          className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {errors.confirmPassword && (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {errors.confirmPassword.message}
                        </p>
                      )}
                    </motion.div>
                  </div>

                  {/* Blood Group, District, Upazila */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <motion.div variants={authFieldVariants}>
                      <label
                        htmlFor="bloodGroup"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        Blood Group
                      </label>
                      <select
                        id="bloodGroup"
                        defaultValue=""
                        {...register("bloodGroup")}
                        className={`${inputClass(!!errors.bloodGroup)} mt-1.5 px-3`}
                      >
                        <option value="" disabled>
                          Select
                        </option>
                        {BLOOD_GROUPS.map((group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ))}
                      </select>
                      {errors.bloodGroup && (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {errors.bloodGroup.message}
                        </p>
                      )}
                    </motion.div>

                    <motion.div variants={authFieldVariants}>
                      <label
                        htmlFor="district"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        District
                      </label>
                      <select
                        id="district"
                        value={selectedDistrict}
                        onChange={handleDistrictChange}
                        className={`${inputClass(!!errors.district)} mt-1.5 px-3`}
                      >
                        <option value="" disabled>
                          Select
                        </option>
                        {DISTRICTS.map((district) => (
                          <option key={district} value={district}>
                            {district}
                          </option>
                        ))}
                      </select>
                      {errors.district && (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {errors.district.message}
                        </p>
                      )}
                    </motion.div>

                    <motion.div variants={authFieldVariants}>
                      <label
                        htmlFor="upazila"
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        Upazila
                      </label>
                      <select
                        id="upazila"
                        disabled={!selectedDistrict}
                        {...register("upazila")}
                        className={`${inputClass(
                          !!errors.upazila,
                        )} mt-1.5 px-3 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]`}
                      >
                        <option value="" disabled>
                          {selectedDistrict ? "Select" : "District first"}
                        </option>
                        {availableUpazilas.map((upazila) => (
                          <option key={upazila} value={upazila}>
                            {upazila}
                          </option>
                        ))}
                      </select>
                      {errors.upazila && (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {errors.upazila.message}
                        </p>
                      )}
                    </motion.div>
                  </div>

                  {/* Avatar Upload */}
                  <motion.div variants={authFieldVariants}>
                    <span className="block text-sm font-medium text-[#0F172A]">
                      Avatar{" "}
                      <span className="font-normal text-[#64748B]">
                        (Optional)
                      </span>
                    </span>
                    <div className="mt-1.5 flex items-center gap-4">
                      {avatarPreview ? (
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#E2E8F0]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={avatarPreview}
                            alt="Avatar preview"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setAvatarPreview(null);
                              setAvatarFile(null);
                            }}
                            aria-label="Remove avatar"
                            className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#0F172A] text-white hover:bg-[#DC2626]"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]">
                          <User className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}

                      <label
                        htmlFor="avatar"
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                      >
                        <Upload
                          className="h-4 w-4 text-[#64748B]"
                          aria-hidden="true"
                        />
                        {avatarPreview ? "Change Photo" : "Upload Photo"}
                        <input
                          id="avatar"
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleAvatarChange}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </motion.div>

                  {/* Terms & Conditions */}
                  <motion.div variants={authFieldVariants}>
                    <label
                      htmlFor="acceptTerms"
                      className="inline-flex cursor-pointer items-start gap-2.5 text-sm text-[#475569] select-none"
                    >
                      <input
                        id="acceptTerms"
                        type="checkbox"
                        {...register("acceptTerms")}
                        className="mt-0.5 h-4 w-4 rounded border-[#E2E8F0] text-[#DC2626] accent-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/25"
                      />
                      <span>
                        I agree to the{" "}
                        <span className="font-medium text-[#0F172A] underline decoration-[#CBD5E1] underline-offset-2">
                          Terms and Conditions
                        </span>{" "}
                        and{" "}
                        <span className="font-medium text-[#0F172A] underline decoration-[#CBD5E1] underline-offset-2">
                          Privacy Policy
                        </span>
                        .
                      </span>
                    </label>
                    {errors.acceptTerms && (
                      <p className="mt-1 text-xs text-[#DC2626]">
                        {errors.acceptTerms.message}
                      </p>
                    )}
                  </motion.div>

                  {/* Submit Button */}
                  <motion.div variants={authFieldVariants} className="pt-1">
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileHover={
                        isSubmitting ? undefined : authButtonMotion.whileHover
                      }
                      whileTap={
                        isSubmitting ? undefined : authButtonMotion.whileTap
                      }
                      transition={authButtonMotion.transition}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#DC2626] px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                          Creating Account...
                        </>
                      ) : (
                        "Create Account"
                      )}
                    </motion.button>
                  </motion.div>
                </form>

                <div className="mt-5 flex items-center gap-3" aria-hidden="true">
                  <span className="h-px flex-1 bg-[#E2E8F0]" />
                  <span className="text-xs font-medium uppercase tracking-wide text-[#94A3B8]">or</span>
                  <span className="h-px flex-1 bg-[#E2E8F0]" />
                </div>
                <GoogleSignInButton
                  page="signup"
                  disabled={isSubmitting}
                  onError={(message) => {
                    setServerError(message);
                    toast.error(message);
                  }}
                />

                <motion.p
                  variants={authFieldVariants}
                  className="mt-6 text-center text-sm text-[#475569]"
                >
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-[#DC2626] transition-colors hover:text-[#B91C1C] focus-visible:outline-none focus-visible:underline"
                  >
                    Sign In
                  </Link>
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </MotionConfig>
  );
}
