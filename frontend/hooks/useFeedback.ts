"use client";

import { useState } from "react";
import { submitFeedback } from "@/lib/api/notifications";
import type { Feedback } from "@/types/notification";

type FeedbackInput = Omit<Feedback, "id">;

export function useFeedback() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function submit(feedback: FeedbackInput) {
    try {
      setLoading(true);
      await submitFeedback({
        ...feedback,
        id: `feedback-${crypto.randomUUID()}`,
      });
      setSubmitted(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit feedback.");
    } finally {
      setLoading(false);
    }
  }

  return { loading, error, submitted, submit };
}
