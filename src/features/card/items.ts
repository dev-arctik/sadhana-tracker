// src/features/card/items.ts
// The names and signs of the parts of a card, the same on the own card and on that of a devotee.
export const ITEMS = {
  rounds: { icon: 'circle-double', title: 'Mala rounds' },
  reading: { icon: 'book-open-page-variant-outline', title: 'Reading' },
  hearing: { icon: 'headphones', title: 'Lecture hearing' },
  seva: { icon: 'heart-outline', title: 'Seva' },
  times: { icon: 'weather-night', title: 'Wake and sleep' },
  phoneWaste: { icon: 'cellphone', title: 'Phone waste' },
} as const;

export type ItemName = keyof typeof ITEMS;

export const ITEM_NAMES = Object.keys(ITEMS) as ItemName[];

// For a name that comes from an address, which may say anything or nothing.
export const isItemName = (name: unknown): name is ItemName => ITEM_NAMES.some((item) => item === name);
