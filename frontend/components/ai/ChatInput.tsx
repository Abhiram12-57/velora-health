interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
}

export function ChatInput({ value, onChange, onSubmit, placeholder = "Ask about your care" }: Readonly<ChatInputProps>) {
  return (
    <form
      className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/80 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      aria-label="Chat input"
    >
      <label className="text-sm font-medium text-foreground" htmlFor="ai-chat-input">
        Message
      </label>
      <textarea
        id="ai-chat-input"
        className="min-h-24 rounded-lg border border-border/70 bg-background px-3 py-2 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label="Type a message"
      />
      <button type="submit" className="w-fit rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground" aria-label="Send message">
        Send
      </button>
    </form>
  );
}
