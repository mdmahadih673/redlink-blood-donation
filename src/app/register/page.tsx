import type { Metadata } from "next";
import { SignUpBrandPanel } from "@/components/auth/SignUpBrandPanel";
import { SignUpForm } from "@/components/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Sign Up — RedLink",
  description: "Create your RedLink blood donation account.",
};

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-12">
      <SignUpBrandPanel />
      <SignUpForm />
    </main>
  );
}
