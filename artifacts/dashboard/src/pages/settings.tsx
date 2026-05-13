import { useUser } from "@clerk/react";
import { UserProfile } from "@clerk/react";
import { Settings } from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SettingsPage() {
  const { user } = useUser();

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Settings
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">Manage your account settings</p>
        </div>
      </div>
      <UserProfile
        path={`${basePath}/settings`}
        routing="path"
        appearance={{
          elements: {
            rootBox: "w-full",
            card: "bg-card border border-card-border shadow-sm rounded-xl",
            headerTitle: "text-foreground",
            headerSubtitle: "text-muted-foreground",
          },
        }}
      />
    </div>
  );
}
