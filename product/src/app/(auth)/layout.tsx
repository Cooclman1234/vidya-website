import Link from "next/link";
import { Logo } from "@/ui/shell/Logo";
import s from "@/ui/features/auth/AuthPage.module.css";

/** Log-in and sign-up: the logo and one form, nothing of the workspace. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.page}>
      <Link href="/" aria-label="Vidya" className={s.logo}>
        <Logo size={24} />
      </Link>
      <main id="main" className={s.main}>
        {children}
      </main>
    </div>
  );
}
