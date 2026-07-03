import React, { useState, useEffect } from 'react';
import { BookOpen, Users, MessageSquare, Sparkles, Settings, LogOut, Bell, Check, X, AlertCircle } from 'lucide-react';

export default function LeftPanel({ user, token, currentView, onViewChange, onLogout, onSettingsOpen, currentTheme }) {
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch incoming connection requests for Notifications panel
  const fetchIncomingRequests = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/connections/incoming', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setIncomingRequests(data);
      }
    } catch (err) {
      console.error('Error fetching incoming requests in LeftPanel:', err);
    }
  };

  useEffect(() => {
    fetchIncomingRequests();
    // Poll for notifications every 10 seconds
    const interval = setInterval(fetchIncomingRequests, 10000);
    return () => clearInterval(interval);
  }, [token]);

  const handleRespondRequest = async (requestId, action) => {
    setError('');
    try {
      const res = await fetch('/api/connections/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ requestId, action })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to respond to request');
      
      // Refresh notifications list after responding
      fetchIncomingRequests();
    } catch (err) {
      console.error(err);
      setError('Could not update connection request.');
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Find Peers', icon: Users },
    { id: 'chat', label: 'Study Chats', icon: MessageSquare },
    { id: 'doubt-solver', label: 'AI Doubt Solver', icon: Sparkles }
  ];

  return (
    <aside className={`h-full flex flex-col border-r glass-panel transition-all duration-300 w-64 xl:w-72 ${
      currentTheme === 'light' ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-950/80 border-slate-900 text-slate-100'
    }`}>
      {/* Branding Header */}
      <div className={`p-6 border-b flex items-center gap-3 ${currentTheme === 'light' ? 'border-slate-200' : 'border-slate-900'}`}>
        <div className="bg-indigo-600 p-2.5 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20 animate-pulse">
          <BookOpen className="w-5 h-5 text-white" />
        </div>
        <div>
          <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-indigo-400 to-blue-400 bg-clip-text text-transparent">
            EduSprout
          </span>
          <span className="block text-[9px] font-bold text-indigo-400 uppercase tracking-widest -mt-0.5">
            LMS Platform
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="p-4 space-y-1">
        <h5 className="px-3 text-[10px] font-bold tracking-wider uppercase text-slate-400 mb-2">Workspace Navigation</h5>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all relative ${
                  isActive
                    ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-inner'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 transition-transform duration-300 ${isActive ? 'scale-110 text-indigo-400' : ''}`} />
                {item.label}
                {isActive && (
                  <span className="absolute right-3 w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-lg shadow-indigo-500/50" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Notifications Panel */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-0">
        <div className="flex items-center justify-between px-3">
          <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-indigo-400 animate-bounce" />
            Notifications
          </h5>
          {incomingRequests.length > 0 && (
            <span className="text-[9px] bg-red-500 text-white font-extrabold px-1.5 py-0.5 rounded-full animate-pulse">
              {incomingRequests.length}
            </span>
          )}
        </div>

        {error && (
          <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-semibold rounded-lg flex items-center gap-1">
            <AlertCircle className="w-3 h-3 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2">
          {incomingRequests.length === 0 ? (
            <div className={`p-4 rounded-xl border text-center space-y-1.5 ${
              currentTheme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/20 border-slate-900'
            }`}>
              <span className="text-xs text-slate-400 font-medium">All caught up! ✨</span>
              <p className="text-[9px] text-slate-500 leading-normal">
                No pending study connection invitations.
              </p>
            </div>
          ) : (
            incomingRequests.map((req) => (
              <div
                key={req.request_id}
                className={`p-3 rounded-xl border space-y-2.5 transition-all shadow-xs ${
                  currentTheme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/40 border-slate-900'
                }`}
              >
                <div>
                  <h6 className="font-bold text-xs">{req.sender_name}</h6>
                  <p className="text-[9px] text-slate-400 truncate">{req.sender_email}</p>
                </div>
                <div className="flex gap-1.5 pt-1.5 border-t border-slate-800/10 grid grid-cols-2">
                  <button
                    onClick={() => handleRespondRequest(req.request_id, 'accept')}
                    className="flex items-center justify-center gap-1 py-1.5 px-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-extrabold shadow-sm transition-all"
                  >
                    <Check className="w-3 h-3" />
                    Accept
                  </button>
                  <button
                    onClick={() => handleRespondRequest(req.request_id, 'reject')}
                    className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10px] font-extrabold border transition-all ${
                      currentTheme === 'light'
                        ? 'border-slate-200 text-slate-500 hover:bg-slate-100'
                        : 'border-slate-900 text-slate-400 hover:bg-slate-900/60'
                    }`}
                  >
                    <X className="w-3 h-3" />
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Settings & Logout (Bottom Panel) */}
      <div className={`p-4 border-t space-y-1.5 ${currentTheme === 'light' ? 'border-slate-200' : 'border-slate-900'}`}>
        <button
          onClick={onSettingsOpen}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-all border border-transparent hover:border-indigo-500/20"
        >
          <Settings className="w-4 h-4" />
          Settings & Theme
        </button>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all border border-transparent hover:border-red-500/20"
        >
          <LogOut className="w-4 h-4" />
          Logout Account
        </button>
      </div>
    </aside>
  );
}
