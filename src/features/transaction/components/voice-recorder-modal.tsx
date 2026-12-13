import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  type AudioRecorder,
  type RecordingOptions,
} from "expo-audio";
import { BlurView } from "expo-blur";
import { File } from "expo-file-system";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Linking, Modal, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { GradientIconButton } from "@/components/gradient-icon-button";
import { AI_GRADIENT, COLORS, RECORDING_GRADIENT } from "@/constants/theme";
import type { ExtractedTransaction } from "@/features/transaction/types";
import { useExtractTransaction } from "@/features/transaction/use-extract-transaction";

// Speech does not need stereo; mono at 64 kbps keeps the upload small.
const RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  bitRate: 64000,
};
const MAX_SECONDS = 60;

type Status = "idle" | "starting" | "recording" | "processing" | "error";
type Problem = "permission" | "failed";

const PROBLEM_MESSAGES: Record<Problem, string> = {
  permission: "Microphone access is off. Allow it to log by voice.",
  failed: "Couldn't process that. Please try again.",
};

/** Starts a recording, or returns false when the microphone is not allowed. */
async function beginRecording(recorder: AudioRecorder) {
  const { granted } = await requestRecordingPermissionsAsync();
  if (!granted) return false;
  await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
  await recorder.prepareToRecordAsync();
  recorder.record();
  return true;
}

/** Stops the recording and returns the file as base64. */
async function finishRecording(recorder: AudioRecorder) {
  await recorder.stop();
  const uri = recorder.uri;
  if (!uri) throw new Error("No recording captured");
  return new File(uri).base64();
}

function PulseRing({ delay }: { delay: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 1600, easing: Easing.out(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
  }, [progress, delay]);

  const style = useAnimatedStyle(() => ({
    opacity: (1 - progress.value) * 0.5,
    transform: [{ scale: 1 + progress.value * 0.9 }],
  }));

  return (
    <Animated.View
      style={style}
      className="absolute w-24 h-24 rounded-full border-2 border-[#0E9C79]"
    />
  );
}

function ProcessingRing() {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 1100, easing: Easing.linear }),
      -1,
      false,
    );
  }, [rotation]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={style} className="absolute w-24 h-24">
      <LinearGradient
        colors={[AI_GRADIENT[1], AI_GRADIENT[0], "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: 96, height: 96, borderRadius: 48, padding: 3 }}
      >
        <View className="flex-1 rounded-full bg-[#161829]" />
      </LinearGradient>
    </Animated.View>
  );
}

type VoiceRecorderModalProps = {
  visible: boolean;
  onClose: () => void;
  onExtracted: (result: ExtractedTransaction) => void;
};

export function VoiceRecorderModal({
  visible,
  onClose,
  onExtracted,
}: VoiceRecorderModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {/* Mounted only while open: closing releases the microphone and resets. */}
      {visible ? (
        <VoiceRecorder onClose={onClose} onExtracted={onExtracted} />
      ) : null}
    </Modal>
  );
}

function VoiceRecorder({
  onClose,
  onExtracted,
}: Omit<VoiceRecorderModalProps, "visible">) {
  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const { fromVoice } = useExtractTransaction();
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState<Problem>("failed");
  const [seconds, setSeconds] = useState(0);
  const closedRef = useRef(false);
  const orbScale = useSharedValue(1);

  useEffect(() => {
    closedRef.current = false;
    return () => {
      closedRef.current = true;
      setAudioModeAsync({ allowsRecording: false }).catch(console.error);
    };
  }, []);

  useEffect(() => {
    if (status === "recording") {
      orbScale.value = withRepeat(
        withSequence(
          withTiming(1.08, {
            duration: 500,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    } else {
      orbScale.value = withTiming(1, { duration: 200 });
    }
  }, [status, orbScale]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));

  const fail = (reason: Problem) => {
    setProblem(reason);
    setStatus("error");
  };

  const startRecording = async () => {
    // "starting" ignores a second tap while the recorder is still preparing.
    setStatus("starting");
    setSeconds(0);
    try {
      const started = await beginRecording(recorder);
      if (!started) return fail("permission");
      setStatus("recording");
    } catch (error) {
      console.error("Couldn't start recording:", error);
      fail("failed");
    }
  };

  const stopRecording = async () => {
    setStatus("processing");
    try {
      const base64 = await finishRecording(recorder);
      const result = await fromVoice(base64, "audio/m4a");
      // The user may have cancelled while waiting.
      if (closedRef.current) return;
      onExtracted(result);
      onClose();
    } catch (error) {
      console.error("Voice extraction failed:", error);
      fail("failed");
    }
  };

  const stopAtLimit = useEffectEvent(stopRecording);

  // Stops by itself at the limit, so a forgotten recording is not too large.
  useEffect(() => {
    if (status !== "recording") return;
    const startedAt = Date.now();
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(elapsed);
      if (elapsed >= MAX_SECONDS) {
        clearInterval(interval);
        stopAtLimit();
      }
    }, 500);
    return () => clearInterval(interval);
  }, [status]);

  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <View className="flex-1 justify-end">
      <BlurView intensity={40} tint="dark" className="absolute inset-0" />
      <LinearGradient
        colors={["#1C1E2E", "#0F1020"]}
        style={{
          width: "100%",
          alignItems: "center",
          overflow: "hidden",
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingHorizontal: 24,
          paddingTop: 28,
          paddingBottom: 40,
        }}
      >
        <View className="w-10 h-1 rounded-full bg-white/15 mb-6" />

        {status === "error" ? (
          <>
            <Feather name="alert-circle" size={32} color={COLORS.coral} />
            <Text className="text-white/60 text-sm mt-3 mb-6 text-center">
              {PROBLEM_MESSAGES[problem]}
            </Text>
            <View className="flex-row gap-2.5">
              <TouchableOpacity
                accessibilityRole="button"
                onPress={onClose}
                className="bg-white/10 rounded-xl px-6 py-3.5"
              >
                <Text className="text-white text-sm font-semibold">Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() =>
                  problem === "permission"
                    ? Linking.openSettings()
                    : setStatus("idle")
                }
                className="bg-brand-blue rounded-xl px-6 py-3.5"
              >
                <Text className="text-white text-sm font-semibold">
                  {problem === "permission" ? "Open Settings" : "Try again"}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <View className="flex-row items-center gap-1.5 mb-1">
              <MaterialCommunityIcons
                name="robot-outline"
                size={13}
                color={COLORS.teal}
              />
              <Text
                style={{ color: COLORS.teal }}
                className="text-[11px] font-semibold tracking-wide uppercase"
              >
                AI voice log
              </Text>
            </View>
            <Text className="text-white text-base font-semibold mb-1">
              {status === "recording"
                ? "Listening…"
                : status === "processing"
                  ? "Understanding that…"
                  : "Tell me about a transaction"}
            </Text>
            <Text className="text-white/50 text-xs mb-8 text-center px-4">
              {status === "recording"
                ? clock
                : status === "processing"
                  ? "Transcribing and extracting the details"
                  : '"I spent 400 on groceries yesterday"'}
            </Text>

            <View className="w-24 h-24 items-center justify-center mb-8">
              {status === "idle" ? (
                <>
                  <PulseRing delay={0} />
                  <PulseRing delay={800} />
                </>
              ) : null}
              {status === "recording" ? (
                <>
                  <PulseRing delay={0} />
                  <PulseRing delay={500} />
                </>
              ) : null}
              {status === "processing" ? <ProcessingRing /> : null}

              <Animated.View style={orbStyle}>
                <GradientIconButton
                  accessibilityLabel={
                    status === "recording" ? "Stop recording" : "Start recording"
                  }
                  icon={status === "recording" ? "square" : "mic"}
                  colors={
                    status === "recording"
                      ? RECORDING_GRADIENT
                      : [AI_GRADIENT[1], AI_GRADIENT[0]]
                  }
                  disabled={status === "starting" || status === "processing"}
                  onPress={
                    status === "recording" ? stopRecording : startRecording
                  }
                />
              </Animated.View>
            </View>

            <TouchableOpacity accessibilityRole="button" onPress={onClose}>
              <Text className="text-white/40 text-sm">Cancel</Text>
            </TouchableOpacity>
          </>
        )}
      </LinearGradient>
    </View>
  );
}
