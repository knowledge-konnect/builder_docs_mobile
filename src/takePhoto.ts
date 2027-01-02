import * as ImagePicker from 'expo-image-picker';
import { text } from '@/en';
import { showToast } from '@/toast';

// Smaller than the camera's own, so it can be sent on a weak network
const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };

const uriOf = (result: ImagePicker.ImagePickerResult) => result.assets?.[0]?.uri;

// Both give the photo's address on the phone, or nothing when the person goes back
export async function takePhoto() {
  try {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return void showToast(text.photo.notAllowed, true);
    return uriOf(await ImagePicker.launchCameraAsync(options));
  } catch {
    showToast(text.photo.noCamera, true);
  }
}

// A logo as it is, because making it smaller here could turn a clear background black
export async function chooseLogo() {
  try {
    const picked = (await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })).assets?.[0];
    return picked && { uri: picked.uri, png: picked.mimeType === 'image/png' || /\.png$/i.test(picked.fileName ?? picked.uri) };
  } catch {
    showToast(text.photo.noGallery, true);
  }
}

// The phone's own photo picker needs no permission. Gives up to most photos.
export async function choosePhotos(most: number): Promise<string[]> {
  try {
    const picked = await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: most > 1, selectionLimit: most, orderedSelection: true });
    return (picked.assets ?? []).slice(0, most).map((one) => one.uri);
  } catch {
    showToast(text.photo.noGallery, true);
    return [];
  }
}
