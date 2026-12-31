import { SettingsForm } from "@/components/admin/panels";
import { Title } from "@/components/admin/ui";
import { emailEnabled } from "@/lib/email";
import { guard } from "@/lib/guard";
import { cardPaymentsEnabled, getSettings } from "@/lib/settings";

export default async function SettingsPage() {
  await guard();
  return (
    <>
      <Title>Settings</Title>
      <SettingsForm initial={await getSettings()} cards={cardPaymentsEnabled()} emails={emailEnabled()} />
    </>
  );
}
