import React from 'react';
import { Plus, MessageSquare, Trash2, X, LogOut } from 'lucide-react';
import { ChatSession } from '../types';

interface SidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  isOpen,
  onClose
}) => {
  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={`fixed inset-0 bg-black/50 z-20 md:hidden transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Sidebar Container */}
      <div
        className={`fixed md:static inset-y-0 left-0 z-30 w-[260px] bg-[#202123] flex flex-col transform transition-transform duration-300 md:transform-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-2 flex-1 overflow-y-auto">
          <button
            onClick={() => {
                onNewChat();
                if (window.innerWidth < 768) onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-md border border-white/20 text-white hover:bg-gray-900 transition-colors mb-4 text-sm"
          >
            <Plus size={16} />
            New chat
          </button>

          <div className="space-y-1">
             {sessions.length === 0 && (
                <div className="text-gray-500 text-xs px-3 py-2">No previous chats</div>
             )}
            {sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => {
                    onSelectSession(session.id);
                    if (window.innerWidth < 768) onClose();
                }}
                className={`group flex items-center gap-3 px-3 py-3 rounded-md cursor-pointer text-sm transition-colors relative ${
                  currentSessionId === session.id
                    ? 'bg-[#343541] text-white'
                    : 'text-gray-300 hover:bg-[#2A2B32]'
                }`}
              >
                <MessageSquare size={16} className="shrink-0" />
                <span className="truncate flex-1">{session.title}</span>
                
                {currentSessionId === session.id && (
                  <button
                    onClick={(e) => onDeleteSession(session.id, e)}
                    className="opacity-100 text-gray-400 hover:text-white p-1 hover:bg-gray-700 rounded"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 border-t border-white/10">
            {/* Mock User Profile */}
            <div className="flex items-center gap-3 px-3 py-3 rounded-md hover:bg-gray-900 cursor-pointer text-sm text-white transition-colors">
                <div className="w-8 h-8 rounded-sm bg-purple-600 flex items-center justify-center text-white font-semibold">
                    U
                </div>
                <div className="flex-1 font-medium">User</div>
                <LogOut size={16} className="text-gray-400" />
            </div>
        </div>

        {/* Mobile Close Button */}
        <button 
            onClick={onClose}
            className="absolute top-2 -right-10 md:hidden text-white p-2"
        >
            <X size={24} />
        </button>
      </div>
    </>
  );
};

export default Sidebar;