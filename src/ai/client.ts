import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from './prompts';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const API_KEY_STORAGE = 'tau_api_key';

let client: Anthropic | null = null;
let conversationHistory: Message[] = [];

export function setApiKey(key: string): void {
  localStorage.setItem(API_KEY_STORAGE, key);
  client = new Anthropic({
    apiKey: key,
    dangerouslyAllowBrowser: true,
  });
}

export function getApiKey(): string | null {
  return localStorage.getItem(API_KEY_STORAGE);
}

export function hasApiKey(): boolean {
  return !!getApiKey();
}

export function initClient(): boolean {
  const key = getApiKey();
  if (key) {
    client = new Anthropic({
      apiKey: key,
      dangerouslyAllowBrowser: true,
    });
    return true;
  }
  return false;
}

export function clearConversation(): void {
  conversationHistory = [];
}

export async function generateQuestion(userInput: string): Promise<string> {
  if (!client) {
    throw new Error('API client not initialized');
  }

  conversationHistory.push({
    role: 'user',
    content: userInput,
  });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 150,
    system: SYSTEM_PROMPT,
    messages: conversationHistory,
  });

  const assistantMessage =
    response.content[0].type === 'text' ? response.content[0].text : '';

  conversationHistory.push({
    role: 'assistant',
    content: assistantMessage,
  });

  return assistantMessage.trim();
}

export async function generateFollowUp(rating?: number): Promise<string> {
  if (!client) {
    throw new Error('API client not initialized');
  }

  // Build context based on rating
  let followUpPrompt: string;

  if (rating && rating >= 4) {
    // High resonance - go deeper into this thread
    followUpPrompt = `[User rated the previous question ${rating}/5 - it resonated strongly. Go DEEPER into this specific area. Ask a more probing follow-up that explores the root cause or underlying belief. Don't change topics.]`;
  } else if (rating && rating >= 2) {
    // Medium resonance - explore adjacent area
    followUpPrompt = `[User rated the previous question ${rating}/5 - somewhat relevant. Explore a related but slightly different angle. The current direction is partially on track.]`;
  } else if (rating === 1) {
    // Low resonance - try different approach
    followUpPrompt = `[User rated the previous question 1/5 - didn't resonate. Try a completely different approach or explore a different aspect of their concern.]`;
  } else {
    // No rating (skip)
    followUpPrompt = `[User skipped rating. Ask a different type of question to explore another angle.]`;
  }

  conversationHistory.push({
    role: 'user',
    content: followUpPrompt,
  });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 150,
    system: SYSTEM_PROMPT,
    messages: conversationHistory,
  });

  const assistantMessage =
    response.content[0].type === 'text' ? response.content[0].text : '';

  conversationHistory.push({
    role: 'assistant',
    content: assistantMessage,
  });

  return assistantMessage.trim();
}

export function getConversationLength(): number {
  return conversationHistory.filter((m) => m.role === 'assistant').length;
}

export function getConversationHistory(): Message[] {
  return [...conversationHistory];
}
