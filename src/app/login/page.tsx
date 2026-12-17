import type { Metadata } from "next";
import { SignInBrandPanel } from "@/components/auth/SignInBrandPanel";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = {
  title: "Sign In — RedLink",
  description: "Sign in to your RedLink blood donation account.",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-12">
      <SignInBrandPanel />
      <SignInForm />
    </main>
  );
}
