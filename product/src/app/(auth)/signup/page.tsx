import type { Metadata } from "next";
import { SignUpForm } from "@/ui/features/auth/SignUpForm";

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage() {
  return <SignUpForm />;
}
