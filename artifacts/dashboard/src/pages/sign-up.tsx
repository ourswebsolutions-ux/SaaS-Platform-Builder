import { SignUp } from "@clerk/react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-sidebar px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center">
              <span className="text-sidebar-primary-foreground font-bold text-sm">A</span>
            </div>
            <span className="text-sidebar-foreground font-semibold text-lg tracking-tight">AutoSocial AI</span>
          </div>
          <p className="text-sidebar-foreground/50 text-sm">Start automating your social media today</p>
        </div>
        <SignUp
          routing="path"
          path={`${basePath}/sign-up`}
          signInUrl={`${basePath}/sign-in`}
          appearance={{
            elements: {
              rootBox: "w-full",
              card: "bg-card border border-card-border shadow-lg rounded-xl",
              headerTitle: "text-foreground",
              headerSubtitle: "text-muted-foreground",
              formFieldLabel: "text-foreground text-sm",
              formFieldInput: "bg-background border-input text-foreground",
              footerAction: "text-muted-foreground",
              footerActionLink: "text-primary",
            },
          }}
        />
      </div>
    </div>
  );
}
