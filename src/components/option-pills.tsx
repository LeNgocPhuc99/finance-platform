import { Text, TouchableOpacity, View } from "react-native";

type Option<T> = {
  key: T;
  label: string;
  /** Emoji shown before the label. */
  icon?: string;
};

type OptionPillsProps<T> = {
  options: Option<T>[];
  value: T;
  onChange: (key: T) => void;
};

/** Wrapping single-choice pills, for choices that should all stay visible. */
export function OptionPills<T extends string>({
  options,
  value,
  onChange,
}: OptionPillsProps<T>) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <TouchableOpacity
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.key)}
            className={`rounded-full border px-3.5 py-2 ${
              selected
                ? "border-brand-blue bg-brand-blue"
                : "border-[#E8E6DF] bg-white dark:border-brand-surface-border dark:bg-brand-surface"
            }`}
          >
            <Text
              className={`text-xs ${selected ? "font-medium text-white" : "text-brand-text-muted dark:text-brand-text-secondary"}`}
            >
              {option.icon ? `${option.icon} ${option.label}` : option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
