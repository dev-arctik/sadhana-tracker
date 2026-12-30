// src/features/update/latest.ts
// Reads latest.json, the small file at every release, and decides what it means for the version on this phone.

export type Latest = { versionCode: number; versionName: string; notes: string; apkUrl: string; minVersionCode: number };

const isCode = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

// Null when it is not what it should be. A person is never sent to an address without encryption.
export function readLatest(value: unknown): Latest | null {
  if (typeof value !== 'object' || value === null) return null;
  const { versionCode, versionName, notes, apkUrl, minVersionCode = 0 } = value as Record<string, unknown>;
  if (!isCode(versionCode) || !isCode(minVersionCode)) return null;
  if (typeof versionName !== 'string' || typeof apkUrl !== 'string' || !apkUrl.startsWith('https://')) return null;
  return { versionCode, versionName, notes: typeof notes === 'string' ? notes : '', apkUrl, minVersionCode };
}

// must: this version can no longer send or fetch. Only when there is a newer one to install, or a mistake in the file would lock everybody out.
export function judge(latest: Latest | null, installed: number): 'none' | 'new' | 'must' {
  if (!latest || latest.versionCode <= installed) return 'none';
  return latest.minVersionCode > installed ? 'must' : 'new';
}
