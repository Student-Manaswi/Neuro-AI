import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { Toaster } from "@/components/ui/sonner";
import { ShieldAlert } from "lucide-react";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist.
        </p>
        <div className="mt-6">
          <Link
            to="/analyze"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Neuro-AI · ME/CFS Biomarker Analyst" },
      {
        name: "description",
        content:
          "AI-driven neuroimaging dashboard for ME/CFS biomarker analysis from DTI brain metrics.",
      },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur">
            <SidebarTrigger />
            <div className="h-5 w-px bg-border" />
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-foreground">Neuro-AI</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">ME/CFS Biomarker Analyst</span>
            </div>
            <div className="ml-auto hidden items-center gap-2 rounded-full bg-warning/15 px-3 py-1 text-[11px] font-medium text-warning-foreground sm:flex">
              <ShieldAlert className="h-3.5 w-3.5 text-warning" />
              Research prototype · not for clinical use
            </div>
          </header>
          <main className="flex-1">
            <Outlet />
          </main>
          <footer className="border-t border-border bg-background px-6 py-4 text-center text-xs text-muted-foreground">
            Neuro-AI is an investigational research interface. It is not a medical device and must
            not be used to inform clinical decisions.
          </footer>
        </div>
      </div>
      <Toaster richColors position="top-right" />
    </SidebarProvider>
  );
}
