export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

export class ContactEmailConfigurationError extends Error {}
export class ContactEmailTestingRecipientError extends Error {}

export async function sendContactEmail(input: ContactMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    throw new ContactEmailConfigurationError(
      "Contact email delivery is not configured.",
    );
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: ["mdmahadih673@gmail.com"],
      reply_to: input.email,
      subject: "RedLink Contact Us message",
      text: `Name: ${input.name}\nEmail: ${input.email}\n\n${input.message}`,
    }),
  });

  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as
      | { message?: unknown }
      | null;
    const providerMessage =
      typeof result?.message === "string" ? result.message : "";
    if (
      response.status === 403 &&
      from.toLowerCase().includes("onboarding@resend.dev") &&
      providerMessage.toLowerCase().includes("only send testing emails to your own email address")
    ) {
      throw new ContactEmailTestingRecipientError(
        "Resend’s testing sender can only deliver to the email address on its account.",
      );
    }
    throw new Error("Email provider rejected the contact message.");
  }
}
