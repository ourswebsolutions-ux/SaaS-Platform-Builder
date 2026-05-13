import { cn } from "@/lib/utils";

type Status = "draft" | "scheduled" | "published" | "failed";
type Platform = "linkedin" | "facebook";

const statusStyles: Record<Status, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  published: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  failed: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const platformStyles: Record<Platform, string> = {
  linkedin: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  facebook: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
};

export function StatusBadge({ status }: { status: Status | string }) {
  const style = statusStyles[status as Status] ?? "bg-muted text-muted-foreground";
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize", style)}>
      {status}
    </span>
  );
}

export function PlatformBadge({ platform }: { platform: Platform | string }) {
  const style = platformStyles[platform as Platform] ?? "bg-muted text-muted-foreground";
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize", style)}>
      {platform}
    </span>
  );
}
