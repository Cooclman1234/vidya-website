import type { Metadata } from "next";
import { WorkstationView } from "@/ui/features/workstation/WorkstationView";

export const metadata: Metadata = { title: "Session" };

type Props = { params: Promise<{ folderId: string; sessionId: string }> };

export default async function SessionPage({ params }: Props) {
  const { folderId, sessionId } = await params;
  return <WorkstationView folderId={folderId} sessionId={sessionId} />;
}
