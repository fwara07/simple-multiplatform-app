import { getUserById } from "@/lib/api";
import { userKeys } from "@/lib/queryKeys";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ context }) => {
    const currentUserId =
      typeof window !== "undefined"
        ? (sessionStorage.getItem("currentUserId") ?? "1")
        : "1";

    const user = await context.queryClient.ensureQueryData({
      queryKey: userKeys.detail(currentUserId),
      queryFn: () => getUserById(currentUserId),
    });

    if (user.role !== "admin") {
      throw redirect({ to: "/" });
    }
  },
  component: () => <Outlet />,
});