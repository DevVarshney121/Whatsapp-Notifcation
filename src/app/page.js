import { Suspense } from "react";
import { getAuthenticatedContext } from "@/lib/supabaseServer";
import MobileAppShell from "@/components/MobileAppShell";

async function AppSessionLoader() {
  const auth = await getAuthenticatedContext();
  return <MobileAppShell initialAuthenticated={Boolean(auth)} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-[440px] min-h-dvh sm:min-h-[600px] sm:h-[min(90dvh,860px)] bg-[#f7f5f0] sm:rounded-[38px] flex items-center justify-center text-xs font-semibold text-slate-500">
          Loading The Elite Stay PG...
        </div>
      }
    >
      <AppSessionLoader />
    </Suspense>
  );
}
