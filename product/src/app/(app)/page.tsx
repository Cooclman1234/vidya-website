import type { Metadata } from "next";
import { DashboardView } from "@/ui/features/dashboard/DashboardView";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return <DashboardView />;
}
