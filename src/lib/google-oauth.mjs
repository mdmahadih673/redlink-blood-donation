export function googleSignInOptions(page) {
  const errorCallbackURL = page === "signup" ? "/register" : "/login";
  return {
    provider: "google",
    callbackURL: "/dashboard",
    newUserCallbackURL: "/dashboard",
    errorCallbackURL,
  };
}

export function getGoogleAuthErrorMessage(search) {
  const error = new URLSearchParams(search).get("error");
  if (!error) return null;
  if (error === "access_denied") {
    return "Google sign-in was cancelled. Please try again.";
  }
  return "Google sign-in failed. Please try again or use email and password.";
}
