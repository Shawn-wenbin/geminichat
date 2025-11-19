import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message, Role, ModelType } from '../types';

// Initialize the API client
const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export const streamChatResponse = async (
  modelId: string,
  history: Message[],
  newMessage: string,
  onChunk: (text: string) => void
): Promise<string> => {
  const ai = getAiClient();

  // Filter out error messages or empty messages from history to prevent API errors
  const validHistory = history.filter(msg => !msg.isError && msg.content.trim() !== '');

  // Convert internal message format to Gemini SDK format
  // The SDK expects role 'user' or 'model'.
  const chatHistory = validHistory.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.content }],
  }));

  // Determine actual model string based on selection
  // If user selected PRO, we use the specific version
  let targetModel = modelId;
  let thinkingBudget = 0;

  if (modelId === ModelType.FLASH_THINKING) {
    targetModel = 'gemini-2.5-flash'; // Use flash base
    thinkingBudget = 1024; // Enable thinking
  }

  const chat: Chat = ai.chats.create({
    model: targetModel,
    history: chatHistory,
    config: {
      thinkingConfig: thinkingBudget > 0 ? { thinkingBudget } : undefined,
    }
  });

  let fullText = '';

  try {
    const resultStream = await chat.sendMessageStream({ message: newMessage });

    for await (const chunk of resultStream) {
      const c = chunk as GenerateContentResponse;
      // Access the text property directly as per guidelines
      const chunkText = c.text;
      if (chunkText) {
        fullText += chunkText;
        onChunk(fullText);
      }
    }
  } catch (error) {
    console.error("Error streaming chat response:", error);
    throw error;
  }

  return fullText;
};

export const generateTitle = async (firstMessage: string): Promise<string> => {
  const ai = getAiClient();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a very short, concise title (maximum 4 words) for a chat that starts with this message: "${firstMessage}". Do not use quotes.`,
    });
    return response.text || 'New Chat';
  } catch (e) {
    return 'New Chat';
  }
};