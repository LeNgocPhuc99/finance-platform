import Feather from "@expo/vector-icons/Feather";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLORS } from "@/constants/theme";
import { MAX_MESSAGE_LENGTH } from "@/features/assistant/api";
import type { ChatMessage } from "@/features/assistant/types";
import { useAskAssistant } from "@/features/assistant/use-ask-assistant";

type ScreenMessage = ChatMessage & {
  /** Shown on screen but never sent to the model. */
  local?: boolean;
};

const SUGGESTED_PROMPTS = [
  "How much did I spend on food this month?",
  "What's my biggest expense this week?",
  "Am I over my monthly budget?",
];

const INITIAL_MESSAGES: ScreenMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    text: "Hi! Ask me anything about your spending in the last 30 days, or your monthly budget.",
    local: true,
  },
];

let messageCount = 0;
const newId = () => `message-${++messageCount}`;

function MessageBubble({ message }: { message: ScreenMessage }) {
  const isUser = message.role === "user";
  return (
    <View className={`mb-3 max-w-[85%] ${isUser ? "self-end" : "self-start"}`}>
      <View
        className={`rounded-2xl px-3.5 py-2.5 ${
          isUser
            ? "bg-brand-bg dark:bg-brand-blue"
            : "border border-[#E8E6DF] bg-white dark:border-brand-surface-border dark:bg-brand-surface"
        }`}
      >
        <Text
          selectable
          className={`text-sm ${
            isUser
              ? "text-white"
              : "text-[#1A1D26] dark:text-brand-text-primary"
          }`}
        >
          {message.text}
        </Text>
      </View>
    </View>
  );
}

export default function AssistantScreen() {
  const ask = useAskAssistant();
  const list = useRef<FlatList<ScreenMessage>>(null);

  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState("");

  const scrollToEnd = () => list.current?.scrollToEnd();

  const sendMessage = (value: string) => {
    const text = value.trim();
    if (!text || ask.isPending) return;

    const question: ScreenMessage = {
      id: newId(),
      role: "user",
      text,
    };
    const next = [...messages, question];
    setMessages(next);
    setInput("");

    ask.mutate(
      next.filter((m) => !m.local),
      {
        onSuccess: (reply) => {
          setMessages((prev) => [
            ...prev,
            { id: newId(), role: "assistant", text: reply },
          ]);
        },
        onError: (error) => {
          console.error("Assistant error:", error);
          const busy =
            error instanceof FunctionsHttpError && error.context.status === 429;
          setMessages((prev) => [
            // An unanswered question stays out of the next request.
            ...prev.map((m) =>
              m.id === question.id ? { ...m, local: true } : m,
            ),
            {
              id: newId(),
              role: "assistant",
              text: busy
                ? "Too many questions right now. Try again in a minute."
                : "Sorry, something went wrong answering that. Try again.",
              local: true,
            },
          ]);
        },
      },
    );
  };

  const canSend = input.trim().length > 0 && !ask.isPending;

  return (
    <View className="flex-1 bg-brand-body dark:bg-brand-bg">
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View className="px-5 pb-2 pt-3">
          <Text className="text-xl font-semibold text-[#1A1D26] dark:text-brand-text-primary">
            Assistant
          </Text>
        </View>

        <KeyboardAvoidingView
          behavior="padding"
          keyboardVerticalOffset={Platform.OS === "ios" ? -70 : 0}
          style={{ flex: 1 }}
        >
          <FlatList
            ref={list}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <MessageBubble message={item} />}
            onContentSizeChange={scrollToEnd}
            // The keyboard shrinks the list; keep the last message in view.
            onLayout={scrollToEnd}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 8,
              paddingBottom: 12,
            }}
            ListFooterComponent={
              ask.isPending ? (
                <View className="mb-3 self-start rounded-2xl border border-[#E8E6DF] bg-white px-3.5 py-2.5 dark:border-brand-surface-border dark:bg-brand-surface">
                  <ActivityIndicator size="small" color="#1A85FF" />
                </View>
              ) : undefined
            }
          />

          {messages.length <= 1 && (
            <View className="gap-2 px-5 pb-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <TouchableOpacity
                  key={prompt}
                  accessibilityRole="button"
                  onPress={() => sendMessage(prompt)}
                  className="self-start rounded-xl border border-[#E8E6DF] bg-white px-3.5 py-2.5 dark:border-brand-surface-border dark:bg-brand-surface"
                >
                  <Text className="text-xs text-brand-text-secondary">
                    {prompt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* On iOS the tab bar overlaps the screen; Android insets it itself. */}
          <View
            className="flex-row items-center gap-2 px-5 pt-2"
            style={{ paddingBottom: Platform.OS === "ios" ? 90 : 12 }}
          >
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask about your money..."
              placeholderTextColor={COLORS.placeholder}
              editable={!ask.isPending}
              maxLength={MAX_MESSAGE_LENGTH}
              accessibilityLabel="Your question"
              className="flex-1 rounded-full border border-[#E8E6DF] bg-white py-3 pl-4 pr-4 text-sm text-[#1A1D26] dark:border-brand-surface-border dark:bg-brand-surface dark:text-brand-text-primary"
              onSubmitEditing={() => sendMessage(input)}
              returnKeyType="send"
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Send"
              onPress={() => sendMessage(input)}
              disabled={!canSend}
              className="h-11 w-11 items-center justify-center rounded-full bg-brand-bg dark:bg-brand-blue"
              style={{ opacity: canSend ? 1 : 0.6 }}
            >
              <Feather name="arrow-up" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
