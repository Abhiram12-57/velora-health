import { PlaceholderProvider, PlaceholderRegistry } from "./provider";

export const placeholderProviders = [
  new PlaceholderProvider("openai", "OpenAI"),
  new PlaceholderProvider("gemini", "Gemini"),
  new PlaceholderProvider("claude", "Claude"),
  new PlaceholderProvider("azure-openai", "Azure OpenAI"),
];

export const aiRegistry = new PlaceholderRegistry();
