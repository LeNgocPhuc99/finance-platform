import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { Feather } from "@expo/vector-icons";
import { format } from "date-fns";
import { useState } from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";

import { COLORS } from "@/constants/theme";

type DateFieldProps = {
  value: Date;
  maximumDate?: Date;
  onChange: (date: Date) => void;
};

/**
 * A date row that opens the platform picker: a dialog on Android, an inline
 * calendar on iOS.
 */
export function DateField({ value, maximumDate, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);

  const picker = (
    <DateTimePicker
      value={value}
      mode="date"
      display="inline"
      presentation="dialog"
      maximumDate={maximumDate}
      accentColor={COLORS.brandBlue}
      onValueChange={(_event, date) => {
        setOpen(false);
        onChange(date);
      }}
      onDismiss={() => setOpen(false)}
    />
  );

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Change date"
        onPress={() => setOpen((current) => !current)}
        className="mb-1 flex-row items-center justify-between rounded-xl border border-[#E8E6DF] bg-white px-4 py-3.5 dark:border-brand-surface-border dark:bg-brand-surface"
      >
        <Text className="text-sm text-brand-bg dark:text-brand-text-primary">
          {format(value, "d MMM yyyy")}
        </Text>
        <Feather name="calendar" size={16} color={COLORS.placeholder} />
      </TouchableOpacity>

      {open && Platform.OS === "ios" ? (
        <View className="overflow-hidden rounded-xl border border-[#E8E6DF] bg-white dark:border-brand-surface-border dark:bg-brand-surface">
          {picker}
        </View>
      ) : null}
      {open && Platform.OS !== "ios" ? picker : null}
    </>
  );
}
