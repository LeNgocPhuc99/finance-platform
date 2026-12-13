import { useUser } from "@clerk/expo";
import { useMutation } from "@tanstack/react-query";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

// Plenty for an 80pt avatar, and small enough to upload quickly.
const AVATAR_SIZE = 512;

/** Picks a square photo and returns it as a small JPEG data URL. */
async function pickAvatar() {
  // The system photo picker needs no permission.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (result.canceled) return null;

  const image = await ImageManipulator.manipulate(result.assets[0].uri, {
    maxWidth: AVATAR_SIZE,
    maxHeight: AVATAR_SIZE,
  }).renderAsync();
  const { base64 } = await image.saveAsync({
    base64: true,
    compress: 0.8,
    format: SaveFormat.JPEG,
  });
  if (!base64) throw new Error("The resized image has no data");
  return `data:image/jpeg;base64,${base64}`;
}

/** `mutate()` opens the picker and sets the Clerk profile photo. */
export function useChangeAvatar() {
  const { user } = useUser();

  return useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      const file = await pickAvatar();
      if (!file) return;
      await user.setProfileImage({ file });
      // Refreshes `imageUrl`, which `useUserSync` then copies to Supabase.
      await user.reload();
    },
  });
}
