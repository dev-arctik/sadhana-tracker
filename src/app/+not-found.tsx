// src/app/+not-found.tsx
// An address that leads nowhere opens the first screen: Today, or the sign-in when nobody is signed in.
// Without this file the framework shows a page of its own, which is made for developers and lists the files of the app.
import { Redirect } from 'expo-router';

export default function NotFoundScreen() {
  return <Redirect href="/" />;
}
