"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useApp, useCurrentUser } from "../di/AppProvider";
import { useAction } from "../hooks/useAction";
import { useLiveQuery } from "../hooks/useLiveQuery";
import { Icon } from "../primitives/Icon";
import { accountPath, dashboardPath, folderPath, landingUrl, loginPath } from "../routes";
import s from "./Sidebar.module.css";

/**
 * What the account button opens: a panel over the page, from the right, with
 * the learner's account and settings, and the way around the workspace. The
 * page stays mounted underneath, so whatever it is doing (a tutor's answer
 * coming in, an answer being checked) goes on. Built on the native <dialog>,
 * so focus trapping, Escape and the backdrop come from the browser.
 */
export function Sidebar({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Following one of its links closes it.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => closeRef.current(), [pathname]);

  return (
    <dialog
      ref={ref}
      id={id}
      className={s.drawer}
      aria-label="Account and menu"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && <Contents pathname={pathname} onClose={onClose} />}
    </dialog>
  );
}

/** Only while open, so the folders are looked up when someone looks. */
function Contents({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const { account } = useApp();
  const user = useCurrentUser();
  const folders = useLiveQuery(["folders"], (app) => app.folders.overview(), []);
  const signOut = useAction(() => account.signOut());

  const leave = async () => {
    if ((await signOut.run()).ok) window.location.assign(loginPath());
  };
  const here = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);

  return (
    <div className={s.body}>
      <header className={s.head}>
        <span className={s.avatar} aria-hidden="true">
          {user.displayName.slice(0, 1).toUpperCase()}
        </span>
        <span className={s.who}>
          <span className={s.name}>{user.displayName}</span>
          <span className={s.email}>{user.email}</span>
        </span>
        <button type="button" className={s.close} onClick={onClose} aria-label="Close menu">
          <Icon name="close" size={18} />
        </button>
      </header>

      <div className={s.account}>
        <Link href={accountPath()} className={s.link} aria-current={here(accountPath())}>
          <Icon name="edit" size={14} />
          <span className={s.label}>Account settings</span>
        </Link>
      </div>

      <nav className={s.nav} aria-label="Workspace">
        <Link href={dashboardPath()} className={s.link} aria-current={pathname === dashboardPath() ? "page" : undefined}>
          Dashboard
        </Link>

        <h2 className={`eyebrow ${s.heading}`}>Your folders</h2>
        {folders.status === "loading" && <p className={s.quiet}>Loading…</p>}
        {folders.status === "error" && <p className="error-text">{folders.error.message}</p>}
        {folders.status === "ready" &&
          (folders.data.length === 0 ? (
            <p className={s.quiet}>No folders yet.</p>
          ) : (
            <ul className={s.list}>
              {folders.data.map(({ folder }) => (
                <li key={folder.id}>
                  <Link href={folderPath(folder.id)} className={s.link} aria-current={here(folderPath(folder.id))}>
                    <Icon name="file" size={14} />
                    <span className={s.label}>{folder.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ))}
      </nav>

      <footer className={s.foot}>
        <a href={landingUrl()} className={s.link}>
          <Icon name="external" size={14} />
          <span className={s.label}>Vidya’s home page</span>
        </a>
        <button type="button" className={s.link} onClick={leave} disabled={signOut.pending}>
          <Icon name="back" size={14} />
          <span className={s.label}>{signOut.pending ? "Logging out…" : "Log out"}</span>
        </button>
        {signOut.error && <p className="error-text">{signOut.error}</p>}
      </footer>
    </div>
  );
}
