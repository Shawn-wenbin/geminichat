import React, { useState, useEffect, useRef } from 'react';
import { Menu, Sparkles, Bot, User as UserIcon } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import Sidebar from './components/Sidebar';
import ChatInput from './components/ChatInput';
import MarkdownRenderer from './components/MarkdownRenderer';
import { streamChatResponse, generateTitle } from './services/geminiService';
import { ChatSession, Message, Role, ModelType } from './types';

const MODELS = [
  { id: ModelType.FLASH, name: 'Gemini 2.5 Flash', description: 'Fastest model for everyday tasks' },
  { id: ModelType.PRO, name: 'Gemini 3 Pro (Preview)', description: 'High intelligence for complex reasoning' },
  { id: ModelType.FLASH_THINKING, name: 'Gemini 2.5 Flash (Thinking)', description: 'Enhanced logic with thinking steps' },
];

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>(ModelType.FLASH);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load sessions from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('gemini-chat-sessions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) {
          setCurrentSessionId(parsed[0].id);
        }
      } catch (e) {
        console.error("Failed to parse sessions", e);
      }
    } else {
        createNewSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save sessions to local storage whenever they change
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('gemini-chat-sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [sessions, currentSessionId]);

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: uuidv4(),
      title: 'New Chat',
      messages: [],
      createdAt: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    return newSession.id;
  };

  const getCurrentMessages = () => {
    const session = sessions.find(s => s.id === currentSessionId);
    return session ? session.messages : [];
  };

  const updateCurrentSessionMessages = (newMessages: Message[]) => {
    setSessions(prev => prev.map(s => 
      s.id === currentSessionId ? { ...s, messages: newMessages } : s
    ));
  };

  const updateSessionTitle = (id: string, title: string) => {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, title } : s));
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSessions = sessions.filter(s => s.id !== id);
    setSessions(newSessions);
    localStorage.setItem('gemini-chat-sessions', JSON.stringify(newSessions));
    
    if (currentSessionId === id) {
        if (newSessions.length > 0) {
            setCurrentSessionId(newSessions[0].id);
        } else {
            setCurrentSessionId(null);
            createNewSession();
        }
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    let activeSessionId = currentSessionId;
    if (!activeSessionId) {
        activeSessionId = createNewSession();
    }

    const userMessage: Message = {
      id: uuidv4(),
      role: Role.USER,
      content: text,
      timestamp: Date.now(),
    };

    // Get current messages properly for the state update
    const currentSession = sessions.find(s => s.id === activeSessionId);
    const previousMessages = currentSession ? currentSession.messages : [];
    
    // Update UI immediately with user message
    const updatedMessagesWithUser = [...previousMessages, userMessage];
    
    setSessions(prev => prev.map(s => 
        s.id === activeSessionId ? { ...s, messages: updatedMessagesWithUser } : s
    ));
    
    setIsLoading(true);

    // Placeholder for AI response
    const aiMessageId = uuidv4();
    const aiPlaceholderMessage: Message = {
      id: aiMessageId,
      role: Role.MODEL,
      content: '', // Starts empty
      timestamp: Date.now(),
    };

    setSessions(prev => prev.map(s => 
        s.id === activeSessionId ? { ...s, messages: [...updatedMessagesWithUser, aiPlaceholderMessage] } : s
    ));

    try {
      // Generate title if it's the first message
      if (previousMessages.length === 0) {
         generateTitle(text).then(title => {
             if (activeSessionId) updateSessionTitle(activeSessionId, title);
         });
      }

      await streamChatResponse(
        selectedModel,
        updatedMessagesWithUser, // History *including* new user message
        text, // prompt
        (streamedText) => {
          setSessions(prev => prev.map(s => {
            if (s.id === activeSessionId) {
               const msgs = [...s.messages];
               const lastMsgIndex = msgs.findIndex(m => m.id === aiMessageId);
               if (lastMsgIndex !== -1) {
                 msgs[lastMsgIndex] = { ...msgs[lastMsgIndex], content: streamedText };
               }
               return { ...s, messages: msgs };
            }
            return s;
          }));
        }
      );
    } catch (error) {
      console.error("Error sending message:", error);
      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
            const msgs = [...s.messages];
            const lastMsgIndex = msgs.findIndex(m => m.id === aiMessageId);
            if (lastMsgIndex !== -1) {
                msgs[lastMsgIndex] = { 
                    ...msgs[lastMsgIndex], 
                    content: "Sorry, I encountered an error processing your request.",
                    isError: true
                };
            }
            return { ...s, messages: msgs };
        }
        return s;
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const activeMessages = getCurrentMessages();

  return (
    <div className="flex h-screen w-full bg-[#343541] text-gray-100 overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={setCurrentSessionId}
        onNewChat={createNewSession}
        onDeleteSession={handleDeleteSession}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full relative w-full">
        
        {/* Header / Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between p-2 md:p-4 bg-[#343541] border-b border-white/5 md:border-none text-gray-200">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 hover:bg-gray-700 rounded-md"
            >
              <Menu size={20} />
            </button>
            
            {/* Model Selector */}
            <div className="relative group">
                <button className="flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-md hover:bg-[#202123] transition-colors">
                    <span>{MODELS.find(m => m.id === selectedModel)?.name}</span>
                    <Sparkles size={14} className="text-yellow-500" />
                </button>
                <div className="absolute top-full left-0 mt-1 w-64 bg-[#202123] border border-gray-700 rounded-lg shadow-xl overflow-hidden hidden group-hover:block z-50">
                    {MODELS.map(model => (
                        <button
                            key={model.id}
                            onClick={() => setSelectedModel(model.id)}
                            className={`w-full text-left px-4 py-3 hover:bg-[#343541] transition-colors ${selectedModel === model.id ? 'bg-[#343541]' : ''}`}
                        >
                            <div className="text-sm font-medium text-gray-100">{model.name}</div>
                            <div className="text-xs text-gray-400 mt-0.5">{model.description}</div>
                        </button>
                    ))}
                </div>
            </div>
          </div>
        </div>

        {/* Chat Scroll Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pb-32 pt-4">
          {activeMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-50">
              <div className="bg-white/10 p-4 rounded-full mb-6">
                <Sparkles size={48} className="text-white" />
              </div>
              <h2 className="text-2xl font-semibold mb-2">How can I help you today?</h2>
            </div>
          ) : (
            <div className="flex flex-col gap-6 md:gap-8">
              {activeMessages.map((msg, index) => (
                <div 
                    key={msg.id} 
                    className={`w-full border-b border-black/10 dark:border-gray-900/50 ${
                        msg.role === Role.MODEL ? 'bg-[#444654]' : 'bg-[#343541]'
                    }`}
                >
                  <div className="max-w-3xl mx-auto p-4 md:py-6 flex gap-4 md:gap-6">
                    <div className="shrink-0 flex flex-col relative items-end">
                      <div className={`w-8 h-8 rounded-sm flex items-center justify-center ${
                          msg.role === Role.USER ? 'bg-purple-600' : 'bg-green-500'
                      }`}>
                        {msg.role === Role.USER ? <UserIcon size={20} /> : <Bot size={20} />}
                      </div>
                    </div>
                    <div className="relative flex-1 overflow-hidden">
                        {msg.role === Role.USER ? (
                            <div className="whitespace-pre-wrap text-gray-100 font-light">
                                {msg.content}
                            </div>
                        ) : (
                            <MarkdownRenderer content={msg.content} />
                        )}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} className="h-12" />
            </div>
          )}
        </div>

        {/* Input Area - Fixed Bottom */}
        <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-[#343541] via-[#343541] to-transparent pt-10 pb-6 px-4">
           <ChatInput onSend={handleSendMessage} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
}