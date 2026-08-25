import type { NotificationPreference } from "@/types/notification";

interface NotificationPreferencesProps {
  preferences: NotificationPreference[];
  onToggle: (id: string) => void;
}

export function NotificationPreferences({ preferences, onToggle }: Readonly<NotificationPreferencesProps>) {
  return (
    <section className="space-y-4" aria-label="Notification preferences">
      {preferences.map((preference) => (
        <label key={preference.id} className="flex items-start justify-between gap-4 rounded-xl border border-border/70 bg-card/80 p-4 text-sm text-foreground" htmlFor={preference.id}>
          <span>
            <span className="block font-medium">{preference.label}</span>
            <span className="mt-1 block text-muted-foreground">{preference.description}</span>
          </span>
          <input
            id={preference.id}
            type="checkbox"
            checked={preference.enabled}
            onChange={() => onToggle(preference.id)}
            aria-label={preference.label}
          />
        </label>
      ))}
    </section>
  );
}
