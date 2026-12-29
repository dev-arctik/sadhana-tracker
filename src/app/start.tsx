// src/app/start.tsx
// The start for a new account. The app shows it by itself after the first sign-in and leaves it when the account is made.
import { useAccount } from '@/features/account/account';
import { StartPages } from '@/features/account/start-pages';

export default function StartScreen() {
  const state = useAccount();
  return state.step === 'start' ? <StartPages key={state.account} id={state.account} /> : null;
}
