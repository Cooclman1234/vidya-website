"use client";

import type { ComponentType } from "react";
import { Registry } from "@/core/shared/Registry";
import { FileSource, LinkSource, NoteSource, type Source } from "@/core/source/Source";
import type { IconName } from "../../primitives/Icon";
import { FilePreview, LinkPreview, NotePreview } from "./previews";

/**
 * How the UI shows one type of source: its icon, its label and how to preview
 * it. This is the UI half of a source type — the domain half lives in
 * core/source/sourceTypes. Lists, pickers and the workstation all go through
 * `presenterFor`, so they never check a source's type themselves.
 */
export interface SourcePresenter {
  readonly id: string;
  readonly label: string;
  readonly icon: IconName;
  readonly Preview: ComponentType<{ source: Source }>;
}

function presenter<T extends Source>(p: {
  id: string;
  label: string;
  icon: IconName;
  is: (s: Source) => s is T;
  Preview: ComponentType<{ source: T }>;
}): SourcePresenter {
  const { Preview, is } = p;
  return {
    id: p.id,
    label: p.label,
    icon: p.icon,
    Preview: ({ source }) => (is(source) ? <Preview source={source} /> : null),
  };
}

export const sourcePresenters = new Registry<SourcePresenter>("source presenter", [
  presenter({
    id: "file",
    label: "File",
    icon: "file",
    is: (s): s is FileSource => s instanceof FileSource,
    Preview: FilePreview,
  }),
  presenter({
    id: "link",
    label: "Link",
    icon: "link",
    is: (s): s is LinkSource => s instanceof LinkSource,
    Preview: LinkPreview,
  }),
  presenter({
    id: "note",
    label: "Note",
    icon: "note",
    is: (s): s is NoteSource => s instanceof NoteSource,
    Preview: NotePreview,
  }),
]);

export function presenterFor(source: Source): SourcePresenter {
  return sourcePresenters.get(source.type);
}
