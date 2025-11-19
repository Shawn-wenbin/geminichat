import React, { useState, useRef, useEffect } from 'react';
import { SendHorizontal, Loader2 } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSend, isLoading }) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  useEffect(() => {
    adjustHeight();
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = () => {
    if (!input.trim() || isLoading) return;
    onSend(input);
    setInput('');
    // Reset height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto p-4">
      <div className="relative flex items-end gap-2 bg-[#40414f] p-3 rounded-xl shadow-md border border-gray-600 focus-within:border-gray-400 transition-colors">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Send a message..."
          rows={1}
          disabled={isLoading}
          className="w-full bg-transparent text-white placeholder-gray-400 resize-none focus:outline-none max-h-[200px] py-1 overflow-y-auto scrollbar-thin"
        />
        <button
          onClick={handleSubmit}
          disabled={!input.trim() || isLoading}
          className={`p-2 rounded-md transition-all duration-200 ${
            input.trim() && !isLoading
              ? 'bg-green-600 text-white hover:bg-green-700'
              : 'bg-transparent text-gray-500 cursor-not-allowed'
          }`}
        >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <SendHorizontal size={18} />}
        </button>
      </div>
      <p className="text-center text-xs text-gray-500 mt-2">
        Gemini may display inaccurate info, including about people, so double-check its responses.
      </p>
    </div>
  );
};

export default ChatInput;