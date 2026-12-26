"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { signInWithSocialProvider } from "@/lib/fetching/auth/auth";
import { googleSignInOptions } from "@/lib/google-oauth.mjs";

type GoogleSignInButtonProps = {
  page: "login" | "signup";
  disabled?: boolean;
  onError: (message: string) => void;
};

export function GoogleSignInButton({
  page,
  disabled = false,
  onError,
}: GoogleSignInButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const { error } = await signInWithSocialProvider(
        googleSignInOptions(page),
      );
      if (error) {
        onError("Google sign-in failed. Please try again or use email and password.");
        setIsLoading(false);
      }
    } catch {
      onError("Unable to connect to Google sign-in. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleGoogleSignIn()}
      disabled={disabled || isLoading}
      className="mt-5 inline-flex h-11 w-full items-center justify-center gap-3 rounded-md border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.62 5.91c4.45-4.11 7.16-10.17 7.16-17.56Z" />
          <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.55 2.56 10.78l7.97-6.19Z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.84 2.3-8.28 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
        </svg>
      )}
      {isLoading ? "Connecting to Google…" : "Continue with Google"}
    </button>
  );
}
