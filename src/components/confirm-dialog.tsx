import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  /** `null` hides the cancel button (for plain notices). */
  cancelLabel?: string | null;
  /** Coral confirm button for actions that cannot be undone. */
  destructive?: boolean;
  /** Shows a spinner on the confirm button and blocks closing. */
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Centered confirmation dialog styled like the rest of the app. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "OK",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancel = () => {
    if (!loading) onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={cancel}
    >
      <View className="flex-1 items-center justify-center px-8">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          onPress={cancel}
          className="absolute inset-0 bg-black/50"
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-sm rounded-2xl border border-[#E8E6DF] bg-white p-5 dark:border-brand-surface-border dark:bg-brand-surface"
        >
          <Text
            accessibilityRole="header"
            className="text-base font-semibold text-[#1A1D26] dark:text-brand-text-primary"
          >
            {title}
          </Text>
          {message ? (
            <Text className="mt-1.5 text-sm text-brand-text-secondary">
              {message}
            </Text>
          ) : null}

          <View className="mt-5 flex-row gap-3">
            {cancelLabel !== null ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={cancel}
                disabled={loading}
                className={`flex-1 items-center rounded-xl border border-[#E8E6DF] py-3 dark:border-brand-surface-border ${loading ? "opacity-50" : ""}`}
              >
                <Text className="text-sm font-medium text-[#1A1D26] dark:text-brand-text-primary">
                  {cancelLabel}
                </Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onConfirm}
              disabled={loading}
              className={`flex-1 items-center rounded-xl py-3 ${destructive ? "bg-brand-coral" : "bg-brand-blue"}`}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-sm font-semibold text-white">
                  {confirmLabel}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
