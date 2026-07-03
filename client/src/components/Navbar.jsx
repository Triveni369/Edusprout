import React from 'react';
import { LogOut, Users, MessageSquare, BookOpen, Settings, Menu, Sparkles } from 'lucide-react';

export default function Navbar({ user, currentView, onViewChange, onLogout, onSettingsOpen, onMenuOpen }) {
  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800 px-6 py-4 flex items-center justify-between">
      {/* Brand logo & Hamburger */}
      <div className="flex items-center gap-3">
        {user && (
          <button
            onClick={onMenuOpen}
            title="Open Academic Planner"
            className="p-2 -ml-2 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-all border border-transparent hover:border-indigo-500/20"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => onViewChange('dashboard')}>
          <div className="bg-indigo-600 p-2 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-indigo-400 to-blue-400 bg-clip-text text-transparent">
            EduSprout
          </span>
        </div>
      </div>

      {/* Navigation controls (Students only) */}
      {user && (
        <nav className="flex items-center gap-2">
          <button
            onClick={() => onViewChange('dashboard')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              currentView === 'dashboard'
                ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Users className="w-4 h-4" />
            Find Peers
          </button>
          <button
            onClick={() => onViewChange('chat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              currentView === 'chat'
                ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Study Chats
          </button>
          <button
            onClick={() => onViewChange('doubt-solver')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              currentView === 'doubt-solver'
                ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            AI Doubt Solver
          </button>
        </nav>
      )}

      {/* User Actions */}
      {user ? (
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col items-end mr-1">
            <span className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
              {user.name}
            </span>
            <span className="text-xs text-slate-400 truncate max-w-[150px]">{user.email}</span>
          </div>
          <div className="h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm text-white uppercase shadow-md bg-gradient-to-tr from-indigo-500 to-blue-500 shadow-indigo-500/10">
            {user.name.charAt(0)}
          </div>
          <button
            onClick={onSettingsOpen}
            title="Settings & Appearance"
            className="p-2 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-all border border-transparent hover:border-indigo-500/20"
          >
            <Settings className="w-5 h-5" />
          </button>
          <button
            onClick={onLogout}
            title="Log Out"
            className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all border border-transparent hover:border-red-500/20"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      ) : (
        <div className="text-xs text-slate-500">Not Logged In</div>
      )}
    </header>
  );
}
