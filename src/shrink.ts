import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const longSide = 1600; // enough to see the work, and about 300 KB, so it goes on a weak network

// Makes a photo small enough to send, as JPEG in base64
export async function shrink(uri: string) {
  const photo = await ImageManipulator.manipulate(uri).renderAsync();
  const size = photo.width >= photo.height ? { width: Math.min(longSide, photo.width) } : { height: Math.min(longSide, photo.height) };
  const small = await ImageManipulator.manipulate(photo).resize(size).renderAsync();
  const { base64 } = await small.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  return base64 ?? '';
}
