import type { Metadata } from "next";
import { FolderView } from "@/ui/features/folder/FolderView";

export const metadata: Metadata = { title: "Folder" };

type Props = { params: Promise<{ folderId: string }> };

export default async function FolderPage({ params }: Props) {
  const { folderId } = await params;
  return <FolderView folderId={folderId} />;
}
