import * as ImagePicker from "expo-image-picker";
import { extractExpiryDate } from "../utils/expiryParser";

export type ScanResult = { date: string | null; text: string };

export async function scanExpiryFromCamera(): Promise<ScanResult | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw new Error("CAMERA_DENIED");

  const shot = await ImagePicker.launchCameraAsync({ quality: 0.8 });
  if (shot.canceled) return null;

  // Loaded only when scanning, so the rest of the app still runs in Expo Go
  let TextRecognition: any;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    TextRecognition = require("@react-native-ml-kit/text-recognition").default;
  } catch {
    throw new Error("SCANNER_UNAVAILABLE");
  }

  let result: { text: string };
  try {
    result = await TextRecognition.recognize(shot.assets[0].uri);
  } catch {
    throw new Error("SCANNER_UNAVAILABLE");
  }

  return { date: extractExpiryDate(result.text), text: result.text };
}
