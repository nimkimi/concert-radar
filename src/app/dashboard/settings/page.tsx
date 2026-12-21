import { redirect } from "next/navigation";
import { AccountPanel } from "@/components/AccountPanel";
import { PageHead } from "@/components/PageHead";
import { SettingsForm } from "@/components/SettingsForm";
import { auth } from "@/lib/auth/nextauth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      cityName: true,
      latitude: true,
      longitude: true,
      radiusKm: true,
      notificationsEnabled: true,
      notificationFrequency: true,
      name: true,
      email: true,
    },
  });
  if (!user) redirect("/");
  const { name, email, ...settings } = user;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title="Settings" />
      <SettingsForm initial={settings} email={email} />
      <AccountPanel name={name} email={email} />
    </div>
  );
}
