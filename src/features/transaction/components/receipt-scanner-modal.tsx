import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GradientIconButton } from "@/components/gradient-icon-button";
import { AI_GRADIENT, COLORS } from "@/constants/theme";

type ReceiptScannerModalProps = {
  visible: boolean;
  onClose: () => void;
  onCaptured: (base64: string, mimeType: string) => void;
};

// Longest side sent to the reader: receipt text stays legible, upload stays small.
const RECEIPT_MAX_SIDE = 1600;

/** Scales the image down and returns it as base64 JPEG. */
async function shrinkReceipt(uri: string) {
  const image = await ImageManipulator.manipulate(uri, {
    maxWidth: RECEIPT_MAX_SIDE,
    maxHeight: RECEIPT_MAX_SIDE,
  }).renderAsync();
  const { base64 } = await image.saveAsync({
    base64: true,
    compress: 0.6,
    format: SaveFormat.JPEG,
  });
  if (!base64) throw new Error("The resized image has no data");
  return base64;
}

/** Opens the system photo picker, which needs no permission. */
async function pickReceiptImage() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
  });
  return result.canceled ? null : result.assets[0].uri;
}

export function ReceiptScannerModal({
  visible,
  onClose,
  onCaptured,
}: ReceiptScannerModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {/* Mounted only while open, so the camera state starts fresh. */}
      {visible ? (
        <ReceiptScanner onClose={onClose} onCaptured={onCaptured} />
      ) : null}
    </Modal>
  );
}

function ReceiptScanner({
  onClose,
  onCaptured,
}: Omit<ReceiptScannerModalProps, "visible">) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const granted = permission?.granted === true;
  const denied = permission !== null && !permission.granted;

  // Ask once, as soon as the current status is known.
  const shouldAsk = permission?.status === "undetermined";
  useEffect(() => {
    if (shouldAsk) requestPermission();
  }, [shouldAsk, requestPermission]);

  const deliver = async (uri: string) => {
    onCaptured(await shrinkReceipt(uri), "image/jpeg");
  };

  const capture = async () => {
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.8 });
    if (!photo) throw new Error("The camera returned no photo");
    await deliver(photo.uri);
  };

  const pick = async () => {
    const uri = await pickReceiptImage();
    if (uri) await deliver(uri);
  };

  /** Runs one capture or pick at a time. */
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.error("Couldn't get the receipt image:", error);
      Alert.alert("Error", "Couldn't get that image. Please try again.");
    }
    setBusy(false);
  };

  return (
    <View className="flex-1 bg-black">
      {granted ? (
        <CameraView
          ref={cameraRef}
          style={{ flex: 1 }}
          facing="back"
          onCameraReady={() => setCameraReady(true)}
        />
      ) : null}

      {granted ? (
        /* Scan-frame overlay */
        <View className="absolute inset-0 items-center justify-center px-10">
          <View
            className="w-full aspect-[3/4] rounded-2xl border-2 border-white/70"
            style={{ borderStyle: "dashed" }}
          />
        </View>
      ) : null}

      {denied ? (
        <View className="absolute inset-0 items-center justify-center px-10">
          <Feather name="camera-off" size={32} color={COLORS.placeholder} />
          <Text className="text-white/70 text-sm mt-3 text-center">
            Camera access is off. Allow it, or pick a photo from your library.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() =>
              permission.canAskAgain
                ? requestPermission()
                : Linking.openSettings()
            }
            className="mt-6 rounded-xl bg-white/10 px-6 py-3.5"
          >
            <Text className="text-white text-sm font-semibold">
              {permission.canAskAgain ? "Allow camera" : "Open Settings"}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Lets taps through to the denied message behind the empty middle. */}
      <SafeAreaView
        style={StyleSheet.absoluteFill}
        edges={["top", "bottom"]}
        pointerEvents="box-none"
      >
        <View className="flex-row items-center justify-between px-5 pt-3">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            className="w-10 h-10 rounded-full bg-black/40 items-center justify-center"
          >
            <Feather name="x" size={18} color="#fff" />
          </TouchableOpacity>
          <View className="flex-row items-center gap-1.5 bg-black/40 rounded-full px-3 py-1.5">
            <MaterialCommunityIcons
              name="robot-outline"
              size={12}
              color={COLORS.teal}
            />
            <Text className="text-white text-[11px] font-medium">
              Align the receipt
            </Text>
          </View>
          <View className="w-10 h-10" />
        </View>

        <View className="flex-1" pointerEvents="none" />

        <View className="flex-row items-center justify-between px-10 pb-6">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Pick from library"
            onPress={() => run(pick)}
            disabled={busy}
            className="w-12 h-12 rounded-full bg-black/40 items-center justify-center"
          >
            <Feather name="image" size={18} color="#fff" />
          </TouchableOpacity>

          <GradientIconButton
            accessibilityLabel="Take photo"
            icon="camera"
            colors={[AI_GRADIENT[1], AI_GRADIENT[0]]}
            size={72}
            iconSize={26}
            loading={busy}
            disabled={!granted || !cameraReady}
            borderColor="rgba(255,255,255,0.85)"
            onPress={() => run(capture)}
          />

          <View className="w-12 h-12" />
        </View>
      </SafeAreaView>
    </View>
  );
}
