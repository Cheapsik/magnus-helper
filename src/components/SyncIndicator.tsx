import { useSyncExternalStore } from "react";
import { Cloud, CloudOff, CloudUpload } from "lucide-react";
import { getSyncStatus, onSyncStatus, retrySync } from "@/lib/cloudSync";
import { cn } from "@/lib/utils";

const waitingChanges = (n: number) =>
  n === 1 ? "1 zmiana czeka" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? `${n} zmiany czekają` : `${n} zmian czeka`;

const presentation = {
  local: [Cloud, "Zapisano lokalnie", "Dane są zapisane na tym urządzeniu."],
  pending: [CloudUpload, "W kolejce", "Zmiany zapisano na tym urządzeniu. Czekają na synchronizację."],
  syncing: [CloudUpload, "Synchronizuję…", "Wysyłam zmiany do chmury."],
  synced: [Cloud, "Zsynchronizowano", "Wszystkie zmiany są w chmurze."],
  offline: [CloudOff, "Brak połączenia", "Dane pozostają zapisane na tym urządzeniu."],
  error: [CloudOff, "Błąd synchronizacji", "Nie udało się potwierdzić zapisu w chmurze."],
  conflict: [CloudOff, "Konflikt danych", "Chmura nie przyjęła zmiany z powodu konfliktu."],
} as const;

export default function SyncIndicator({ compact }: { compact?: boolean }) {
  const { phase, pending, canRetry } = useSyncExternalStore(onSyncStatus, getSyncStatus);
  const [Icon, label, detail] = presentation[phase];
  const title = [detail, pending ? `${waitingChanges(pending)}.` : "", canRetry ? "Kliknij, aby ponowić." : ""].filter(Boolean).join(" ");
  const warning = phase === "offline" || phase === "error" || phase === "conflict";
  const content = <>
    <Icon className="h-4 w-4 shrink-0" aria-hidden />
    <span role="status" className={compact ? "sr-only" : "whitespace-nowrap"}>{label}</span>
  </>;
  const className = cn("flex items-center gap-1.5 px-2 text-[length:--fs-sm]", warning ? "text-primary" : "text-muted-foreground");

  if (canRetry) return (
    <button type="button" className={cn(className, "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")} title={title}
      aria-label={`${label}. Ponów synchronizację`} onClick={() => void retrySync()}>
      {content}
    </button>
  );
  return <span className={className} title={title}>{content}</span>;
}
