export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
}

export enum ModelType {
  FLASH = 'gemini-2.5-flash',
  PRO = 'gemini-3-pro-preview', // Using preview as per guidelines for complex tasks
  FLASH_THINKING = 'gemini-2.5-flash-thinking' // Conceptual, mapping to flash with thinking config
}

export interface ModelConfig {
  id: string;
  name: string;
  description: string;
}