// src/features/account/photo.ts
// Lets the person choose a photo with Android's own photo picker, which needs no permission, and makes it small on the phone.
// The photo is drawn again from its dots, so the place and time that a camera writes into a photo do not come along.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { getPendingResultAsync, type ImagePickerAsset, launchImageLibraryAsync } from 'expo-image-picker';

import { shrink } from './shrink';

// Thrown with a message for the person.
export class PhotoProblem extends Error {}

const NOT_USABLE = 'This photo cannot be used. Please choose another one.';

async function makeSmall({ uri, width, height }: ImagePickerAsset): Promise<string> {
  const save = async (side: number, compress: number) => {
    const image = await ImageManipulator.manipulate(uri).resize({ width: side, height: side }).renderAsync();
    return (await image.saveAsync({ base64: true, compress, format: SaveFormat.JPEG })).base64!;
  };
  const photo = await shrink(Math.min(width, height), save).catch((error) => {
    console.error(error);
    return null;
  });
  if (!photo) throw new PhotoProblem(NOT_USABLE);
  return photo;
}

// Null when the person closed the picker without choosing.
export async function pickPhoto(): Promise<string | null> {
  const { assets } = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], shape: 'oval' }).catch((error) => {
    console.error(error);
    throw new PhotoProblem(NOT_USABLE);
  });
  return assets ? makeSmall(assets[0]) : null;
}

// On a phone with little memory Android may close the app while the picker is open. The chosen photo is then waiting here.
export async function findWaitingPhoto(): Promise<string | null> {
  const waiting = await getPendingResultAsync();
  return waiting && 'assets' in waiting && waiting.assets ? makeSmall(waiting.assets[0]) : null;
}

export const showPhoto = (photo: string) => ({ uri: `data:image/jpeg;base64,${photo}` });
