import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type FormSheetModalProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Set false while saving so the form cannot be closed halfway. */
  dismissible?: boolean;
  children: ReactNode;
};

/** Bottom sheet for short forms. Knows nothing about what the form saves. */
export function FormSheetModal({
  visible,
  title,
  onClose,
  dismissible = true,
  children,
}: FormSheetModalProps) {
  const insets = useSafeAreaInsets();
  const close = () => {
    if (dismissible) onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <KeyboardAvoidingView behavior="padding" className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={close}
          className="absolute inset-0 bg-black/50"
        />
        <View className="max-h-[85%] rounded-t-2xl bg-brand-body dark:bg-brand-surface">
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 20,
              paddingBottom: insets.bottom + 12,
            }}
          >
            <Text
              accessibilityRole="header"
              className="mb-4 text-base font-semibold text-[#1A1D26] dark:text-brand-text-primary"
            >
              {title}
            </Text>
            {children}
            <TouchableOpacity
              accessibilityRole="button"
              onPress={close}
              disabled={!dismissible}
              className={`items-center py-3 ${dismissible ? "" : "opacity-50"}`}
            >
              <Text className="text-sm text-brand-text-secondary">Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
