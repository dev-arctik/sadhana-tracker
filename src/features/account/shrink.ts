// src/features/account/shrink.ts
// Makes a photo small enough to send and to store. The server refuses a larger one.
export const PHOTO = { side: 512, bytes: 100 * 1024 };

// Tried one after the other until the photo is small enough. A face stays clear for longer with fewer details than with fewer dots.
const TRIES = [
  { side: 512, quality: 0.8 },
  { side: 512, quality: 0.6 },
  { side: 512, quality: 0.4 },
  { side: 384, quality: 0.4 },
  { side: 256, quality: 0.4 },
];

// Four letters of base64 hold three bytes. The signs at the end only fill up.
const bytesOf = (base64: string) => (base64.length * 3) / 4 - (base64.match(/=*$/)?.[0].length ?? 0);

// save makes a square JPEG with this side and quality and gives it back in base64. A small photo is never made larger.
export async function shrink(side: number, save: (side: number, quality: number) => Promise<string>): Promise<string | null> {
  for (const { side: most, quality } of TRIES) {
    const photo = await save(Math.min(side, most), quality);
    if (bytesOf(photo) <= PHOTO.bytes) return photo;
  }
  return null;
}
