import type { Metadata } from "next";
import { LoginForm } from "@/ui/features/auth/LoginForm";

export const metadata: Metadata = { title: "Log in" };

const NOTICES: Record<string, string> = {
  confirm: "That confirmation link didn’t work. It may have expired: log in, or sign up again for a new one.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { next, error } = await searchParams;
  return <LoginForm next={next} notice={error ? NOTICES[error] : undefined} />;
}
