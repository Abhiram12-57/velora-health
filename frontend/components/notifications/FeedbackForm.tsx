import { useState } from "react";

interface FeedbackFormProps {
  onSubmit: (value: { topic: string; message: string; contactEmail: string }) => void;
}

export function FeedbackForm({ onSubmit }: Readonly<FeedbackFormProps>) {
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  return (
    <form
      className="space-y-4 rounded-xl border border-border/70 bg-card/80 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ topic, message, contactEmail });
      }}
      aria-label="Feedback form"
    >
      <label className="block text-sm font-medium text-foreground" htmlFor="feedback-topic">
        Topic
        <input id="feedback-topic" className="mt-1 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="Feedback topic" />
      </label>
      <label className="block text-sm font-medium text-foreground" htmlFor="feedback-message">
        Message
        <textarea id="feedback-message" className="mt-1 min-h-24 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={message} onChange={(event) => setMessage(event.target.value)} aria-label="Feedback message" />
      </label>
      <label className="block text-sm font-medium text-foreground" htmlFor="feedback-email">
        Contact email
        <input id="feedback-email" className="mt-1 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} aria-label="Contact email" />
      </label>
      <button type="submit" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">Submit feedback</button>
    </form>
  );
}
