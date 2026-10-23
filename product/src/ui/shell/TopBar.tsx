"use client";

import Link from "next/link";
import { useCurrentUser } from "../di/AppProvider";
import { accountPath } from "../routes";
import { Logo } from "./Logo";
import s from "./TopBar.module.css";

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * The bar every signed-in page opens with: the logo (home), where you are,
 * and who you are. `full` lets it span the viewport for the workstation,
 * which is not set in the page column.
 */
export function TopBar({ crumbs = [], full = false }: { crumbs?: readonly Crumb[]; full?: boolean }) {
  const user = useCurrentUser();

  return (
    <header className={s.bar}>
      <div className={full ? s.full : "wrap"}>
        <div className={s.inner}>
          <Link href="/" aria-label="Vidya — dashboard" className={s.home}>
            <Logo size={20} />
          </Link>

          {crumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className={s.crumbs}>
              <ol>
                {crumbs.map((crumb, i) => {
                  const last = i === crumbs.length - 1;
                  return (
                    <li key={`${crumb.label}-${i}`}>
                      <span className={s.sep} aria-hidden="true">
                        /
                      </span>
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

          <Link href={accountPath()} className={s.user} aria-label={`${user.displayName}: your account`}>
            <span className={s.userName}>{user.displayName}</span>
            <span className={s.avatar} aria-hidden="true">
              {user.displayName.slice(0, 1).toUpperCase()}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
