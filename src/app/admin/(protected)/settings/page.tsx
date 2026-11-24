import StorageSettings from '@/components/admin/storage-settings';
import ContactSettings from '@/components/admin/contact-settings';
export default function SettingsPage() {
  return (
    <div className="space-y-16">
      <StorageSettings />
      <ContactSettings />
    </div>
  );
}
