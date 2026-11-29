import NetInfo from "@react-native-community/netinfo";
import {
  focusManager,
  onlineManager,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

// React Query only knows browser events, so feed it the native ones.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    // `isConnected` is null while unknown; treat that as online.
    setOnline(state.isConnected !== false);
  }),
);

/** Refetches stale queries when the app returns to the foreground. */
export function useAppFocusRefetch() {
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });
    return () => subscription.remove();
  }, []);
}

/** Drops all cached data when the signed-in area unmounts (sign-out). */
export function useClearCacheOnSignOut() {
  const queryClient = useQueryClient();
  useEffect(() => () => queryClient.clear(), [queryClient]);
}
