const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
    return "Choose a JPEG, PNG, WebP, or GIF image.";
  }
  if (file.size > MAX_AVATAR_SIZE) {
    return "Avatar image must be 2MB or smaller.";
  }
  return null;
}

export async function uploadAvatarToImageBB(file: File): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) throw new Error(validationError);

  const apiKey = process.env.NEXT_PUBLIC_IMAGEBB_API_KEY;
  if (!apiKey) throw new Error("Avatar upload is not configured. Please try again later.");

  const formData = new FormData();
  formData.append("image", file);

  let response: Response;
  try {
    response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      { method: "POST", body: formData },
    );
  } catch {
    throw new Error("Avatar upload failed. Check your connection and try again.");
  }

  const result = await response.json().catch(() => null);
  const url = result?.data?.url;
  if (!response.ok || result?.success !== true || typeof url !== "string") {
    throw new Error("Image hosting could not save your avatar. Please try again.");
  }

  try {
    const hostedUrl = new URL(url);
    if (hostedUrl.protocol !== "https:") throw new Error();
    return hostedUrl.toString();
  } catch {
    throw new Error("Image hosting returned an invalid avatar URL.");
  }
}
