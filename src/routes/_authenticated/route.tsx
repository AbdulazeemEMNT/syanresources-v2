import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      const isIntelligence = location.pathname.startsWith("/intelligence");
      throw redirect({ to: isIntelligence ? "/intelligence/sign-in" : "/auth" });
    }

    const user = data.user;

    return { user };
  },
  component: () => <Outlet />,
});
