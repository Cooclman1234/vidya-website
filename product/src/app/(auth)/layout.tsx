import { Logo } from "@/ui/shell/Logo";
import { landingUrl } from "@/ui/routes";
import s from "@/ui/features/auth/AuthPage.module.css";

/** Log-in and sign-up: the logo (back to the landing site) and one form, nothing of the workspace. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.page}>
      <a href={landingUrl()} aria-label="Vidya — the landing page" className={s.logo}>
        <Logo size={24} />
      </a>
      <main id="main" className={s.main}>
        {children}
      </main>
    </div>
  );
}
