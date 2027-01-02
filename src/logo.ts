import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// A logo or a signature as text, the way the website saves it. A PNG stays one, so its clear background does not turn black.
// The longest side is the same as on the website: 400 for a logo, 600 for a signature.
export async function logoOf({ uri, png }: { uri: string; png: boolean }, longSide = 400) {
  const picture = await ImageManipulator.manipulate(uri).renderAsync();
  const size = picture.width >= picture.height ? { width: Math.min(longSide, picture.width) } : { height: Math.min(longSide, picture.height) };
  const small = await ImageManipulator.manipulate(picture).resize(size).renderAsync();
  const { base64 } = await small.saveAsync({ format: png ? SaveFormat.PNG : SaveFormat.JPEG, compress: 0.82, base64: true });
  return `data:image/${png ? 'png' : 'jpeg'};base64,${base64}`;
}
