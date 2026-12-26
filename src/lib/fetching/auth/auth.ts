import { authClient } from "@/lib/auth-client";

type EmailSignInInput = Parameters<typeof authClient.signIn.email>[0];
type EmailSignUpInput = Parameters<typeof authClient.signUp.email>[0];
type SocialSignInInput = Parameters<typeof authClient.signIn.social>[0];

export function signInWithEmail(input: EmailSignInInput) {
  return authClient.signIn.email(input);
}

export function signUpWithEmail(input: EmailSignUpInput) {
  return authClient.signUp.email(input);
}

export function signInWithSocialProvider(input: SocialSignInInput) {
  return authClient.signIn.social(input);
}

export function signOutRequest() {
  return authClient.signOut();
}
