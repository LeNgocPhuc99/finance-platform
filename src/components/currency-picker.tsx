import cc from "currency-codes";
import getSymbol from "currency-symbol-map";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import {
  Modal,
  SectionList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export type CurrencyEntry = {
  code: string;
  name: string;
  symbol: string;
};

// ISO 4217 "X" codes are metals and test codes, except these regional currencies.
const REGIONAL_X_CODES = new Set(["XAF", "XCD", "XOF", "XPF"]);

export const ALL_CURRENCIES: CurrencyEntry[] = cc
  .codes()
  .filter((code) => !code.startsWith("X") || REGIONAL_X_CODES.has(code))
  .map((code) => ({
    code,
    name: cc.code(code)?.currency ?? code,
    symbol: getSymbol(code) ?? code,
  }));

const POPULAR_CODES = ["USD", "EUR", "VND", "JPY", "GBP"];

/** The selected currency (if not already popular) followed by the popular ones. */
function pinnedCurrencies(selectedCode: string) {
  const codes = POPULAR_CODES.includes(selectedCode)
    ? POPULAR_CODES
    : [selectedCode, ...POPULAR_CODES];
  return codes.flatMap(
    (code) => ALL_CURRENCIES.find((c) => c.code === code) ?? [],
  );
}

type CurrencyPickerProps = {
  visible: boolean;
  selectedCode: string;
  onSelect: (currency: CurrencyEntry) => void;
  onClose: () => void;
};

export function CurrencyPicker({
  visible,
  selectedCode,
  onSelect,
  onClose,
}: CurrencyPickerProps) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  // Pinned shortcuts when browsing; a single flat result list when searching.
  const sections = query
    ? [
        {
          title: "Results",
          data: ALL_CURRENCIES.filter(
            (c) =>
              c.code.toLowerCase().includes(query) ||
              c.name.toLowerCase().includes(query),
          ),
        },
      ].filter((section) => section.data.length > 0)
    : [
        { title: "Popular", data: pinnedCurrencies(selectedCode) },
        { title: "All currencies", data: ALL_CURRENCIES },
      ];

  const close = () => {
    setSearch("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      {/* Background goes on a View: className on SafeAreaView is not applied here. */}
      <View className="flex-1 bg-brand-body dark:bg-brand-bg">
        <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
          <View className="flex-row items-center justify-between px-5 pt-3">
            <Text
              accessibilityRole="header"
              className="text-xl font-bold text-[#1A1D26] dark:text-brand-text-primary"
            >
              Select currency
            </Text>
            <TouchableOpacity
              onPress={close}
              accessibilityRole="button"
              className="py-2 pl-4"
            >
              <Text className="text-base text-brand-blue">Cancel</Text>
            </TouchableOpacity>
          </View>
          <View className="px-5 py-2">
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search by code or name…"
              placeholderTextColor="#8A8D96"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search currency"
              className="rounded-full border border-[#E8E6DF] bg-white px-5 py-2.5 text-base text-[#1A1D26] dark:border-brand-text-muted dark:bg-brand-surface dark:text-brand-text-primary"
            />
          </View>

          <SectionList
            sections={sections}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section }) => (
              <Text className="px-5 pb-1 pt-4 text-sm font-semibold text-brand-text-secondary">
                {section.title}
              </Text>
            )}
            ListEmptyComponent={
              <Text className="px-5 py-6 text-center text-brand-text-secondary">
                No currency found.
              </Text>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: item.code === selectedCode }}
                onPress={() => {
                  setSearch("");
                  onSelect(item);
                }}
                className="flex-row items-center border-b border-[#F0EDE6] px-5 py-3.5 dark:border-brand-surface-border"
              >
                <Text className="w-12 text-base text-brand-text-secondary">
                  {item.symbol}
                </Text>
                <Text className="w-14 text-base font-medium text-[#1A1D26] dark:text-brand-text-primary">
                  {item.code}
                </Text>
                <Text
                  className="flex-1 text-base text-brand-text-secondary"
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                {item.code === selectedCode && (
                  <SymbolView
                    name={{ ios: "checkmark", android: "check", web: "check" }}
                    size={18}
                    tintColor="#1A85FF"
                  />
                )}
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </View>
    </Modal>
  );
}
