// src/features/people/guide-offer.tsx
// The box on Today that offers to find a mentor or counsellor. It goes for good with "Not now", or as soon as there is a link or a request.
import { people } from '@/features/account/account';
import { OfferBox } from '@/ui/offer-box';
import { openScreen } from '@/ui/tap-guard';

import { OFFER } from './people-store';
import { usePeople } from './use-people';

export function GuideOffer() {
  const { links, closed } = usePeople();
  if (links?.length !== 0 || closed.has(OFFER)) return null;
  return <OfferBox title="Do you have a mentor or counsellor?" text="They can follow your days and write to you." label="Find them" onPress={() => openScreen('/search')} onClose={() => people!.closeNotice(OFFER)} />;
}
