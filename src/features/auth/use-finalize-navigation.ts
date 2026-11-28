import { useRouter, type Href } from "expo-router";

type NavigateArgs = {
  session: { currentTask?: unknown } | null | undefined;
  decorateUrl: (url: string) => string;
};

/** `navigate` callback shared by Clerk's sign-in and sign-up `finalize()`. */
export function useFinalizeNavigation() {
  const router = useRouter();

  return ({ session, decorateUrl }: NavigateArgs) => {
    // Pending session tasks have no screen in this app yet.
    if (session?.currentTask) return;
    router.replace(decorateUrl("/") as Href);
  };
}
