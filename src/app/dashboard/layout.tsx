import { redirect } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { auth } from "@/lib/auth/nextauth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/");
  return (
    <>
      <AppNav />
      {/* The bottom padding clears the tab bar on phones. */}
      <main className="frame grow pt-5 pb-32 md:pt-8 md:pb-24">{children}</main>
    </>
  );
}
