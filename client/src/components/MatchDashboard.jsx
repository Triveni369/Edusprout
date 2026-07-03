import React, { useState, useEffect } from 'react';
import { Sparkles, MessageSquare, Clock, Target, GraduationCap, X, ChevronRight, UserPlus, UserCheck } from 'lucide-react';

export default function MatchDashboard({ user, token, onConnectChat }) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Selection state for multiple mutual courses
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [allCourses, setAllCourses] = useState([]);
  const [startingImage, setStartingImage] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch('/api/courses')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load courses');
        return res.json();
      })
      .then((data) => setAllCourses(data))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetch(`/api/matches/${user.id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load matches');
        return res.json();
      })
      .then((data) => {
        setMatches(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to load matches. Make sure backend and database are online.');
        setLoading(false);
      });
  }, [user, token]);

  const handleDirectChatLaunch = async (peerId) => {
    try {
      const res = await fetch('/api/chat-rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ peerId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to open chat room');

      onConnectChat(data.room_id);
    } catch (err) {
      console.error(err);
      alert('Error opening chat room: ' + err.message);
    }
  };

  const handleSendRequest = async (peerId) => {
    try {
      const res = await fetch('/api/connections/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ peerId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send connection request');
      
      // Update local state
      setMatches(prev => prev.map(m => 
        m.id === peerId ? { ...m, connectionStatus: 'pending_sent' } : m
      ));
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  const handleAcceptRequest = async (requestId, peerId) => {
    try {
      const res = await fetch('/api/connections/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ requestId, action: 'accept' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to accept request');
      
      // Update local state
      setMatches(prev => prev.map(m => 
        m.id === peerId ? { ...m, connectionStatus: 'accepted' } : m
      ));
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Dashboard Banner Image */}
      <div className="w-full h-48 sm:h-64 rounded-2xl overflow-hidden relative border border-slate-800/80 shadow-xl">
        <img 
          src="/dashboard-bg.png" 
          alt="Students studying" 
          className="w-full h-full object-cover opacity-75 select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent flex flex-col justify-end p-6">
          <h2 className="text-2xl font-extrabold text-white drop-shadow-md">
            Welcome to Your Study Hub, {user?.name || 'Scholar'}!
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-lg drop-shadow">
            Connect with peers, track your daily topics checklist in the planner drawer, and launch collaborative study sessions.
          </p>
        </div>
      </div>

      {/* Dashboard Welcome Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 flex items-center gap-2">
            Find Study Partners
            <Sparkles className="w-6 h-6 text-indigo-400 fill-indigo-400/20" />
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            We've calculated match percentages based on your overlapping classes, routines, and goals.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-24 flex flex-col justify-center items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm animate-pulse">Calculating peer overlaps...</p>
        </div>
      ) : (
        <>
          {matches.length === 0 ? (
            <div className="glass-panel text-center py-20 rounded-2xl border border-slate-800 space-y-4">
              <div className="h-16 w-16 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto text-slate-500">
                <GraduationCap className="w-8 h-8" />
              </div>
              <div className="max-w-sm mx-auto">
                <h3 className="text-lg font-bold text-slate-200">No matches found yet</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Try editing your profile to add more courses or adjust your study preferences.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {matches.map((match) => (
                <div key={match.id} className="glass-card rounded-2xl p-6 relative flex flex-col justify-between group">
                  
                  {/* Score & Basic Info */}
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="space-y-1">
                      <h3 className="font-bold text-lg text-slate-100 group-hover:text-indigo-300 transition-colors">
                        {match.name}
                      </h3>
                      <p className="text-xs text-slate-500">{match.email}</p>
                    </div>

                    {/* Circular Score Badge */}
                    <div className="relative w-16 h-16 flex items-center justify-center flex-shrink-0">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          className="text-slate-800"
                          strokeWidth="4"
                          fill="transparent"
                          stroke="currentColor"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          className="text-indigo-500 transition-all duration-1000"
                          strokeWidth="4"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 28}
                          strokeDashoffset={2 * Math.PI * 28 * (1 - match.match_percentage / 100)}
                          strokeLinecap="round"
                          stroke="currentColor"
                        />
                      </svg>
                      <span className="absolute text-xs font-bold text-slate-200">{match.match_percentage}%</span>
                    </div>
                  </div>



                  {/* Habits & Preferences */}
                  <div className="border-t border-slate-800/60 pt-4 mb-6 grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900/40 p-2 rounded-lg border border-slate-800/30">
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      <span className="truncate">{match.schedule_preference}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900/40 p-2 rounded-lg border border-slate-800/30">
                      <Target className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="truncate">{match.study_goal}</span>
                    </div>
                  </div>

                  {/* Action Button */}
                  {match.connectionStatus === 'accepted' ? (
                    <button
                      onClick={() => handleDirectChatLaunch(match.id)}
                      className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white py-3 rounded-xl font-semibold transition-all border border-slate-700/50 hover:border-indigo-500 shadow-sm"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Chat Room
                    </button>
                  ) : match.connectionStatus === 'pending_sent' ? (
                    <button
                      disabled
                      className="w-full flex items-center justify-center gap-2 bg-slate-900 text-slate-500 py-3 rounded-xl font-semibold border border-slate-850 cursor-not-allowed"
                    >
                      <Clock className="w-4 h-4" />
                      Request Sent
                    </button>
                  ) : match.connectionStatus === 'pending_received' ? (
                    <button
                      onClick={() => handleAcceptRequest(match.requestId, match.id)}
                      className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-semibold transition-all shadow-sm"
                    >
                      <UserCheck className="w-4 h-4" />
                      Accept Request
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSendRequest(match.id)}
                      className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-indigo-650 text-slate-200 hover:text-white py-3 rounded-xl font-semibold transition-all border border-slate-700/50 hover:border-indigo-500 shadow-sm"
                    >
                      <UserPlus className="w-4 h-4" />
                      Send Request
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
