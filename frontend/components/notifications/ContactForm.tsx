import { useState } from "react";

interface ContactFormProps {
  onSubmit: (value: { name: string; email: string; message: string }) => void;
}

export function ContactForm({ onSubmit }: Readonly<ContactFormProps>) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  return (
    <form
      className="space-y-4 rounded-xl border border-border/70 bg-card/80 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ name, email, message });
      }}
      aria-label="Contact form"
    >
      <label className="block text-sm font-medium text-foreground" htmlFor="contact-name">
        Name
        <input id="contact-name" className="mt-1 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={name} onChange={(event) => setName(event.target.value)} aria-label="Contact name" />
      </label>
      <label className="block text-sm font-medium text-foreground" htmlFor="contact-email">
        Email
        <input id="contact-email" className="mt-1 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={email} onChange={(event) => setEmail(event.target.value)} aria-label="Contact email" />
      </label>
      <label className="block text-sm font-medium text-foreground" htmlFor="contact-message">
        Message
        <textarea id="contact-message" className="mt-1 min-h-24 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={message} onChange={(event) => setMessage(event.target.value)} aria-label="Contact message" />
      </label>
      <button type="submit" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">Send message</button>
    </form>
  );
}
