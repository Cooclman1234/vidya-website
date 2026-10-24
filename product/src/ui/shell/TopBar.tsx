"use client";

import Link from "next/link";
import { useState } from "react";
import { useCurrentUser } from "../di/AppProvider";
import { Icon } from "../primitives/Icon";
import { landingUrl } from "../routes";
import { Logo } from "./Logo";
import { Sidebar } from "./Sidebar";
import s from "./TopBar.module.css";

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * The bar every signed-in page opens with: the logo (out to the landing
 * site), where you are, and who you are — which opens the sidebar, over the
 * page. `back` puts a back button where the logo is, a step up from here
 * (the workstation has it). `full` lets the bar span the viewport for the
 * workstation, which is not set in the page column.
 */
export function TopBar({
  crumbs = [],
  full = false,
  back,
}: {
  crumbs?: readonly Crumb[];
  full?: boolean;
  back?: Crumb & { href: string };
}) {
  const user = useCurrentUser();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className={s.bar}>
      <div className={full ? s.full : "wrap"}>
        <div className={s.inner}>
          {back ? (
            <Link href={back.href} className={s.back} aria-label={`Back to ${back.label}`} title={`Back to ${back.label}`}>
              <Icon name="back" size={18} />
            </Link>
          ) : (
            <a href={landingUrl()} className={s.home} aria-label="Vidya — the landing page">
              <Logo size={20} />
            </a>
          )}

          {crumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className={s.crumbs}>
              <ol>
                {crumbs.map((crumb, i) => {
                  const last = i === crumbs.length - 1;
                  return (
                    <li key={`${crumb.label}-${i}`}>
                      {(i > 0 || !back) && (
                        <span className={s.sep} aria-hidden="true">
                          /
                        </span>
                      )}
                      {crumb.href && !last ? (
                        <Link href={crumb.href} className={s.crumb}>
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className={`${s.crumb} ${s.crumbCurrent}`} aria-current={last ? "page" : undefined}>
                          {crumb.label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}

          <button
            type="button"
            className={s.user}
            aria-label={`${user.displayName}: your account and menu`}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="app-menu"
            onClick={() => setMenuOpen(true)}
          >
            <span className={s.userName}>{user.displayName}</span>
            <span className={s.avatar} aria-hidden="true">
              {user.displayName.slice(0, 1).toUpperCase()}
            </span>
          </button>
        </div>
      </div>
      <Sidebar id="app-menu" open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}
