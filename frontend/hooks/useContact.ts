"use client";

import { useState } from "react";
import { submitContactRequest } from "@/lib/api/notifications";
import type { ContactRequest } from "@/types/notification";

type ContactRequestInput = Omit<ContactRequest, "id">;

export function useContact() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function submit(request: ContactRequestInput) {
    try {
      setLoading(true);
      await submitContactRequest({
        ...request,
        id: `contact-${crypto.randomUUID()}`,
      });
      setSubmitted(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit contact request.");
    } finally {
      setLoading(false);
    }
  }

  return { loading, error, submitted, submit };
}
