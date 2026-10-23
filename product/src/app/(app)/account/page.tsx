import type { Metadata } from "next";
import { AccountView } from "@/ui/features/auth/AccountView";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return <AccountView />;
}
