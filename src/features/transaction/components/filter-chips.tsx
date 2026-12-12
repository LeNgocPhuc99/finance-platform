import { ScrollView, Text, TouchableOpacity } from "react-native";

export type FilterOption<T> = { label: string; value: T };

type FilterChipsProps<T> = {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** One horizontally scrolling row of single-choice chips. */
export function FilterChips<T extends string | null>({
  options,
  value,
  onChange,
}: FilterChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <TouchableOpacity
            key={option.value ?? "all"}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`rounded-full border px-3.5 py-1.5 ${
              selected
                ? "border-brand-blue bg-brand-blue"
                : "border-[#E8E6DF] bg-white dark:border-brand-surface-border dark:bg-brand-surface"
            }`}
          >
            <Text
              className={`text-xs ${selected ? "text-white" : "text-brand-text-secondary"}`}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
