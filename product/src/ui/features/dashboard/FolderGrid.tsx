"use client";

import Link from "next/link";
import type { FolderOverview } from "@/application/FolderService";
import { Icon } from "../../primitives/Icon";
import { PlusSign } from "../../primitives/PlusSign";
import { formatShortDate } from "../../format";
import { folderPath } from "../../routes";
import s from "./FolderGrid.module.css";

/** The dashboard grid: the add tile, then every folder. */
export function FolderGrid({
  items,
  onAdd,
}: {
  items: readonly FolderOverview[];
  onAdd: () => void;
}) {
  return (
    <ul className={s.grid}>
      <li>
        <AddFolderTile onClick={onAdd} first={items.length === 0} />
      </li>
      {items.map((item) => (
        <li key={item.folder.id}>
          <FolderTile item={item} />
        </li>
      ))}
    </ul>
  );
}

function AddFolderTile({ onClick, first }: { onClick: () => void; first: boolean }) {
  return (
    <button type="button" className={s.add} onClick={onClick}>
      <span className={s.addSign}>
        <PlusSign size={22} />
      </span>
      <span className={s.addLabel}>{first ? "Create your first folder" : "New folder"}</span>
      <span className={s.addHint}>One per university course</span>
    </button>
  );
}

function FolderTile({ item }: { item: FolderOverview }) {
  const { folder, sourceCount, sessionCount } = item;

  return (
    <Link href={folderPath(folder.id)} className={s.tile}>
      <div className={s.tileHead}>
        <span className={`chip ${folder.supportsSessions ? "chip--accent" : ""}`}>
          {folder.kind.label}
          {folder.kind.beta && " · Beta"}
        </span>
        <Icon name="arrow" size={18} className={s.arrow} />
      </div>

      <div className={s.tileBody}>
        <h3 className={s.name}>{folder.name}</h3>
        {folder.description ? (
          <p className={s.description}>{folder.description}</p>
        ) : (
          <p className={`${s.description} ${s.descriptionEmpty}`}>No description</p>
        )}
      </div>

      <dl className={s.stats}>
        <div>
          <dt>Sources</dt>
          <dd>{sourceCount}</dd>
        </div>
        {folder.supportsSessions && (
          <div>
            <dt>Sessions</dt>
            <dd>{sessionCount}</dd>
          </div>
        )}
        <div className={s.updated}>
          <dt>Updated</dt>
          <dd>{formatShortDate(folder.updatedAt)}</dd>
        </div>
      </dl>
    </Link>
  );
}
