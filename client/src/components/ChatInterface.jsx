import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Send, MessageSquare, BookOpen, Clock, Target, Calendar, UserCheck, Phone, PhoneOff, Mic, MicOff, UserPlus, Users, X, Volume2, Sparkles, Paperclip, FileText, Image, Download } from 'lucide-react';

export default function ChatInterface({ user, token, initialRoomId }) {
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [socket, setSocket] = useState(null);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Group study features & voice calling states
  const [roomMembers, setRoomMembers] = useState([]);
  const [inVoiceCall, setInVoiceCall] = useState(false);
  const [voiceUsers, setVoiceUsers] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [inviting, setInviting] = useState(false);

  // AI Doubt Solver & AI Voice Tutor states
  const [aiSpeakingText, setAiSpeakingText] = useState('');
  const [aiDisplayedSpeech, setAiDisplayedSpeech] = useState('');
  const [aiIsSpeaking, setAiIsSpeaking] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('ALL');

  const messagesEndRef = useRef(null);
  const activeRoomRef = useRef(null);
  const chatFileInputRef = useRef(null);
  const [selectedChatFile, setSelectedChatFile] = useState(null);
  const [uploadingChatFile, setUploadingChatFile] = useState(false);

  // Keep activeRoomRef synchronized to prevent stale WebSocket closures
  useEffect(() => {
    activeRoomRef.current = activeRoom;
  }, [activeRoom]);

  // Discussion countdown timer logic
  useEffect(() => {
    if (!activeRoom) return;
    setTimeLeft(600); // 10 minutes
  }, [activeRoom?.room_id]);

  useEffect(() => {
    if (!activeRoom || timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeRoom?.room_id, timeLeft]);

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // 1. Establish socket connection on mount, close on unmount
  useEffect(() => {
    // In dev, Vite is on :3000, Server is on :5000. Connect to port 5000 directly.
    const serverUrl = window.location.hostname === 'localhost' ? 'http://localhost:5000' : '';
    const socketConn = io(serverUrl);
    
    setSocket(socketConn);

    socketConn.on('connect', () => {
      console.log('Socket.io connected to server');
      if (activeRoomRef.current) {
        socketConn.emit('get_voice_users', activeRoomRef.current.room_id);
      }
    });

    // Receive message socket event listener
    socketConn.on('receive_message', (msg) => {
      // Append message if it belongs to the currently active room
      setActiveRoom((currentActiveRoom) => {
        if (currentActiveRoom && parseInt(msg.room_id) === parseInt(currentActiveRoom.room_id)) {
          setMessages((prev) => {
            // Avoid duplicate message renders
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev, msg];
          });
        }
        return currentActiveRoom;
      });

      // Update last message preview in room list
      setRooms((prevRooms) =>
        prevRooms.map((r) =>
          parseInt(r.room_id) === parseInt(msg.room_id)
            ? { ...r, last_message: msg.message_text, last_message_time: msg.sent_at }
            : r
        )
      );
    });

    // Receive voice state updates
    socketConn.on('voice_users_updated', (data) => {
      const currentActiveRoom = activeRoomRef.current;
      if (currentActiveRoom && parseInt(data.roomId) === parseInt(currentActiveRoom.room_id)) {
        setVoiceUsers(data.users || []);
      }
    });

    // Receive AI Tutor speech transcript
    socketConn.on('ai_speak_transcript', (data) => {
      const currentActiveRoom = activeRoomRef.current;
      if (currentActiveRoom && parseInt(data.roomId) === parseInt(currentActiveRoom.room_id)) {
        setAiSpeakingText(data.text || '');
        setAiDisplayedSpeech('');
        setAiIsSpeaking(!!data.text);
      }
    });

    return () => {
      socketConn.disconnect();
      console.log('Socket.io disconnected');
    };
  }, []);

  // Typewriter animation and text-to-speech for AI voice tutor speech
  useEffect(() => {
    if (!aiSpeakingText) {
      setAiDisplayedSpeech('');
      setAiIsSpeaking(false);
      window.speechSynthesis?.cancel();
      return;
    }

    setAiIsSpeaking(true);
    let index = 0;
    setAiDisplayedSpeech('');
    
    // Play text-to-speech in English
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel(); // Cancel any ongoing speech
      
      // Clean non-Latin scripts (Telugu: \u0C00-\u0C7F, Devanagari: \u0900-\u097F)
      const cleanSpeech = aiSpeakingText
        .replace(/[\u0C00-\u0C7F]/g, '')
        .replace(/[\u0900-\u097F]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
        
      const utterance = new SpeechSynthesisUtterance(cleanSpeech);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }

    const interval = setInterval(() => {
      setAiDisplayedSpeech((prev) => {
        const nextChar = aiSpeakingText.charAt(index);
        index++;
        if (index >= aiSpeakingText.length) {
          clearInterval(interval);
          setAiIsSpeaking(false);
          // Automatically dismiss AI Tutor from voice call after 1.5 seconds delay
          setTimeout(() => {
            handleDismissAiTutor();
          }, 1500);
        }
        return prev + nextChar;
      });
    }, 45);

    return () => {
      clearInterval(interval);
      window.speechSynthesis?.cancel();
    };
  }, [aiSpeakingText]);

  // 2. Fetch user's active rooms
  useEffect(() => {
    fetchRooms();
  }, [token, initialRoomId]);

  const fetchRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/chat-rooms', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch rooms');
      
      setRooms(data);
      
      // If we have an initialRoomId passed from Dashboard, find it and make it active
      if (initialRoomId) {
        const found = data.find((r) => parseInt(r.room_id) === parseInt(initialRoomId));
        if (found) {
          handleSelectRoom(found, socket);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingRooms(false);
    }
  };

  // 3. Sync socket room state on activeRoom changes
  const handleSelectRoom = async (room, currentSocket) => {
    const activeSocket = currentSocket || socket;
    
    // Leave voice call of previous room if user was in one
    if (inVoiceCall && activeRoom && activeSocket) {
      activeSocket.emit('leave_voice', { roomId: activeRoom.room_id, userId: user.id });
      setInVoiceCall(false);
      setIsMuted(false);
      setVoiceUsers([]);
    }

    setActiveRoom(room);
    setMessages([]);
    setLoadingMessages(true);
    setRoomMembers([]); 
    setVoiceUsers([]);
    
    // Clear AI States
    setAiSpeakingText('');
    setAiDisplayedSpeech('');
    setAiIsSpeaking(false);

    if (activeSocket) {
      activeSocket.emit('join_room', room.room_id);
      // Fetch active voice users immediately
      activeSocket.emit('get_voice_users', room.room_id);
    }

    try {
      const res = await fetch(`/api/chat-rooms/${room.room_id}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load messages');
      setMessages(data);
      
      // Load room members
      await fetchRoomMembers(room.room_id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const fetchRoomMembers = async (roomId) => {
    try {
      const res = await fetch(`/api/chat-rooms/${roomId}/members`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setRoomMembers(data);
      }
    } catch (err) {
      console.error("Error fetching room members:", err);
    }
  };

  const handleToggleVoiceCall = () => {
    if (!activeRoom || !socket) return;

    if (inVoiceCall) {
      // Leave voice
      socket.emit('leave_voice', { roomId: activeRoom.room_id, userId: user.id });
      setInVoiceCall(false);
      setIsMuted(false);
    } else {
      // Join voice
      socket.emit('join_voice', {
        roomId: activeRoom.room_id,
        user: { id: user.id, name: user.name }
      });
      setInVoiceCall(true);
      setIsMuted(false);
    }
  };

  const handleToggleMute = () => {
    if (!activeRoom || !socket || !inVoiceCall) return;
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    socket.emit('toggle_mute', {
      roomId: activeRoom.room_id,
      userId: user.id,
      isMuted: newMuted
    });
  };

  // --- AI Doubt Solver & Voice Tutor handlers ---
  const handleInviteAiTutor = () => {
    if (socket && activeRoom) {
      socket.emit('join_voice_ai', { roomId: activeRoom.room_id });
    }
  };

  const handleDismissAiTutor = () => {
    if (socket && activeRoom) {
      socket.emit('leave_voice_ai', { roomId: activeRoom.room_id });
    }
  };

  const handleRequestAiSpeech = (text) => {
    if (socket && activeRoom && text.trim()) {
      socket.emit('ai_request_speech', { roomId: activeRoom.room_id, questionText: text });
    }
  };

  const handleOpenInviteModal = async () => {
    setShowInviteModal(true);
    setLoadingStudents(true);
    try {
      const res = await fetch('/api/students', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setStudents(data);
      }
    } catch (err) {
      console.error("Error fetching students:", err);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleInviteStudent = async (peerId) => {
    if (!activeRoom || inviting) return;
    setInviting(true);
    try {
      const res = await fetch(`/api/chat-rooms/${activeRoom.room_id}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ peerId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to invite student');
      
      // Reload room members list and close modal
      await fetchRoomMembers(activeRoom.room_id);
      await fetchRooms(); // Refresh left panel rooms list
      setShowInviteModal(false);
    } catch (err) {
      alert(err.message);
    } finally {
      setInviting(false);
    }
  };

  // 4. Auto-scroll to bottom of messages container
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 5. Send message handler and file upload logic
  const handleChatFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB limit.");
      return;
    }
    setSelectedChatFile(file);
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if ((!newMessageText.trim() && !selectedChatFile) || !activeRoom || !socket || uploadingChatFile) return;

    let attachmentUrl = null;
    setUploadingChatFile(true);

    try {
      if (selectedChatFile) {
        // Read file as Base64 data URL
        const base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(selectedChatFile);
        });

        // Upload to server REST API
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            fileName: selectedChatFile.name,
            fileType: selectedChatFile.type,
            fileData: base64Data
          })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Upload failed');
        attachmentUrl = data.url;
      }

      // Send payload over WebSocket
      socket.emit('send_message', {
        roomId: activeRoom.room_id,
        senderId: user.id,
        text: newMessageText.trim(),
        attachmentUrl: attachmentUrl
      });

      setNewMessageText('');
      setSelectedChatFile(null);
      if (chatFileInputRef.current) chatFileInputRef.current.value = '';
    } catch (err) {
      console.error(err);
      alert('Error sending message: ' + err.message);
    } finally {
      setUploadingChatFile(false);
    }
  };

  // 6. Group rooms by shared course, filtered by selected subject filter
  const filteredRooms = selectedSubjectFilter === 'ALL'
    ? rooms
    : rooms.filter((room) => room.course_code === selectedSubjectFilter);

  const groupedRooms = filteredRooms.reduce((acc, room) => {
    const courseCode = room.course_code;
    if (!acc[courseCode]) {
      acc[courseCode] = {
        courseName: room.course_name,
        rooms: [],
      };
    }
    acc[courseCode].rooms.push(room);
    return acc;
  }, {});

  // Formatting date string
  const formatTime = (isoString) => {
    if (!isoString) return '';
    let dateStr = isoString;
    if (typeof dateStr === 'string') {
      // If it is a raw SQLite timestamp like "2026-05-28 03:15:54"
      if (!dateStr.includes('T') && !dateStr.includes('Z') && !dateStr.includes('+')) {
        dateStr = dateStr.replace(' ', 'T') + 'Z';
      }
    }
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateLabel = (isoString) => {
    if (!isoString) return '';
    let dateStr = isoString;
    if (typeof dateStr === 'string') {
      if (!dateStr.includes('T') && !dateStr.includes('Z') && !dateStr.includes('+')) {
        dateStr = dateStr.replace(' ', 'T') + 'Z';
      }
    }
    const date = new Date(dateStr);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const displayRoomName = roomMembers.length > 0 
    ? roomMembers.filter(m => parseInt(m.id) !== parseInt(user.id)).map(m => m.name).join(', ') 
    : activeRoom?.peer_name || '';

  const eligibleStudents = activeRoom ? students.filter(s => {
    if (s.connectionStatus !== 'accepted') return false;
    const isEnrolledInSameCourse = s.enrolled_courses?.some(c => 
      parseInt(c.id) === parseInt(activeRoom.course_id) || 
      c.code === activeRoom.course_code
    );
    if (!isEnrolledInSameCourse) return false;
    const isAlreadyMember = roomMembers.some(m => parseInt(m.id) === parseInt(s.id));
    return !isAlreadyMember;
  }) : [];

  return (
    <div className="h-[calc(100vh-80px)] flex border border-slate-800 rounded-2xl overflow-hidden glass-panel">
      {/* Left panel: Active Chat Rooms */}
      <aside className="w-1/3 border-r border-slate-800 flex flex-col bg-slate-950/40">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="font-bold text-slate-200 text-md flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-indigo-400" />
            Study Partners
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-bold text-slate-400">
            {filteredRooms.length} active
          </span>
        </div>

        {/* Subject Filter Selector */}
        <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950/20 flex items-center justify-between gap-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Filter Subject:</label>
          <select
            value={selectedSubjectFilter}
            onChange={(e) => setSelectedSubjectFilter(e.target.value)}
            className="flex-1 max-w-[170px] bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg py-1 px-2 text-[11px] text-slate-250 focus:outline-none focus:border-indigo-500 transition-all font-semibold"
          >
            <option value="ALL">All Subjects</option>
            <option value="MATHS">Maths</option>
            <option value="BIOLOGY">Biology</option>
            <option value="PHYSICS">Physics</option>
            <option value="CHEMISTRY">Chemistry</option>
            <option value="ZOOLOGY">Zoology</option>
            <option value="GEOGRAPHY">Geography</option>
            <option value="HISTORY">History</option>
          </select>
        </div>

        {/* Scrollable room groups list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {loadingRooms ? (
            <div className="h-full flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              {selectedSubjectFilter === 'ALL'
                ? 'No active chats. Match with peers on the dashboard to start!'
                : `No active chats for ${selectedSubjectFilter.charAt(0) + selectedSubjectFilter.slice(1).toLowerCase()}.`}
            </div>
          ) : (
            Object.entries(groupedRooms).map(([courseCode, group]) => {
              const displayCode = courseCode === 'null' || !courseCode || courseCode === 'undefined' ? 'GENERAL' : courseCode;
              const displayName = courseCode === 'null' || !courseCode || courseCode === 'undefined' ? 'General Discussion / Any Subject' : group.courseName;
              return (
                <div key={courseCode} className="space-y-1">
                  {/* Course Header Group */}
                  <div className="flex items-center gap-1.5 px-2 py-1">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="text-[10px] font-extrabold text-indigo-400 tracking-wider uppercase">
                      {displayCode}
                    </span>
                    <span className="text-[10px] text-slate-500 truncate max-w-[150px]" title={displayName}>
                      - {displayName}
                    </span>
                  </div>

                {/* Rooms belonging to this course */}
                <div className="space-y-1">
                  {group.rooms.map((room) => {
                    const isSelected = activeRoom && activeRoom.room_id === room.room_id;
                    return (
                      <button
                        key={room.room_id}
                        onClick={() => handleSelectRoom(room)}
                        className={`w-full flex flex-col items-start p-3 rounded-xl transition-all border text-left ${
                          isSelected
                            ? 'bg-indigo-600/10 border-indigo-500/40 text-slate-100 shadow-md'
                            : 'bg-transparent border-transparent hover:bg-slate-900/40 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="w-full flex justify-between items-baseline mb-1">
                          <span className="font-bold text-xs text-slate-200">{room.peer_name}</span>
                          <span className="text-[9px] text-slate-500">{formatTime(room.last_message_time)}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate w-full">
                          {room.last_message || <span className="italic text-slate-600">No messages yet</span>}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )
          })
          )}
        </div>
      </aside>

      {/* Right panel: Chat Message Window */}
      <section className="flex-1 flex flex-col bg-slate-900/10">
        {activeRoom ? (
          <>
            {/* Viewport Header */}
            <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between bg-slate-950/20 gap-3">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2 overflow-hidden">
                  {roomMembers.length > 0 ? (
                    roomMembers.slice(0, 3).map((m) => (
                      <div 
                        key={m.id}
                        className="inline-block h-8 w-8 rounded-full ring-2 ring-slate-950 bg-gradient-to-tr from-indigo-600 to-blue-600 flex items-center justify-center font-bold text-slate-100 uppercase text-xs"
                        title={m.name}
                      >
                        {m.name.charAt(0)}
                      </div>
                    ))
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-600 to-blue-600 flex items-center justify-center font-bold text-slate-100 uppercase text-xs">
                      {activeRoom.peer_name.charAt(0)}
                    </div>
                  )}
                  {roomMembers.length > 3 && (
                    <div className="inline-block h-8 w-8 rounded-full ring-2 ring-slate-950 bg-slate-850 flex items-center justify-center font-bold text-slate-400 text-xs">
                      +{roomMembers.length - 3}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-200 text-sm max-w-[250px] md:max-w-[400px] truncate" title={displayRoomName}>
                    {displayRoomName || activeRoom.peer_name}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    {/* Mutual course badge */}
                    <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[9px] border border-indigo-500/20 font-bold rounded">
                      {activeRoom.course_code || 'GENERAL'}
                    </span>
                    <span className="text-[10px] text-slate-300 font-semibold">
                      {activeRoom.course_name || 'General Discussion / Any Subject'}
                    </span>
                    <span className="text-slate-600 font-medium text-[9px]">•</span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      ({roomMembers.length || 2} of 4 members)
                    </span>
                  </div>
                </div>
              </div>

              {/* Roster Controls & Voice Call Toggle */}
              <div className="flex items-center gap-2">
                {/* Invite Button (only for student role, and if members < 4) */}
                {user.role === 'student' && roomMembers.length < 4 && (
                  <button
                    onClick={handleOpenInviteModal}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/10 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all text-xs font-bold"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Invite</span>
                  </button>
                )}

                {/* Voice Call Button */}
                <button
                  onClick={handleToggleVoiceCall}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all text-xs font-bold ${
                    inVoiceCall
                      ? 'bg-rose-600/20 border-rose-500/30 text-rose-400 hover:bg-rose-600 hover:text-white'
                      : 'bg-emerald-600/20 border-emerald-500/30 text-emerald-400 hover:bg-emerald-600 hover:text-white'
                  }`}
                >
                  {inVoiceCall ? <PhoneOff className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
                  <span>{inVoiceCall ? 'Leave Voice' : 'Join Voice'}</span>
                </button>


              </div>
            </div>

            {/* Active Voice Call Panel */}
            {voiceUsers.length > 0 && (
              <div className="bg-slate-950/60 border-b border-slate-800 p-4 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-semibold text-slate-350">
                      Study Room Voice Call ({voiceUsers.length} active)
                    </span>
                  </div>
                  
                  {/* Local Controls (if current user is in call) */}
                  {inVoiceCall && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleToggleMute}
                        className={`p-1.5 rounded-lg border transition-all ${
                          isMuted
                            ? 'bg-rose-600/20 border-rose-500/30 text-rose-400 hover:bg-rose-600 hover:text-white'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                        }`}
                        title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                      >
                        {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      </button>

                      {/* AI Tutor Call Controls */}
                      {user.role === 'student' && (
                        <>
                          {!voiceUsers.some(u => u.userId === 'ai_tutor') ? (
                            <button
                              onClick={handleInviteAiTutor}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-650 hover:bg-indigo-650 text-white text-[10px] font-bold transition-all shadow-sm"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Invite AI Tutor</span>
                            </button>
                          ) : (
                            <button
                              onClick={handleDismissAiTutor}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600/20 border border-rose-500/30 text-rose-400 hover:bg-rose-600 hover:text-white text-[10px] font-bold transition-all"
                            >
                              <PhoneOff className="w-3.5 h-3.5" />
                              <span>Dismiss AI</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Grid of Call Participants */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {voiceUsers.map((voiceUser) => {
                    const isSelf = parseInt(voiceUser.userId) === parseInt(user.id);
                    const isAiTutor = voiceUser.userId === 'ai_tutor';
                    const showSpeakingRipple = isAiTutor ? aiIsSpeaking : !voiceUser.isMuted;
                    
                    return (
                      <div
                        key={voiceUser.userId}
                        className="bg-slate-900/60 border border-slate-850 rounded-xl p-3 flex flex-col items-center justify-center relative overflow-hidden transition-all hover:border-slate-805"
                      >
                        <div className="relative mb-2">
                          <div
                            className={`h-12 w-12 rounded-full bg-slate-850 flex items-center justify-center font-bold text-slate-200 text-sm transition-all ${
                              showSpeakingRipple ? 'ring-2 ring-emerald-500 animate-pulse bg-indigo-950/20' : 'ring-1 ring-slate-700'
                            }`}
                          >
                            {isAiTutor ? '🤖' : voiceUser.name.charAt(0).toUpperCase()}
                          </div>
                          
                          {isAiTutor ? (
                            aiIsSpeaking ? (
                              <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-1 border border-slate-900 shadow">
                                <Volume2 className="w-2.5 h-2.5 animate-bounce" />
                              </div>
                            ) : (
                              <div className="absolute -bottom-1 -right-1 bg-slate-700 text-white rounded-full p-1 border border-slate-900 shadow">
                                <MicOff className="w-2.5 h-2.5" />
                              </div>
                            )
                          ) : voiceUser.isMuted ? (
                            <div className="absolute -bottom-1 -right-1 bg-rose-600 text-white rounded-full p-1 border border-slate-900 shadow">
                              <MicOff className="w-2.5 h-2.5" />
                            </div>
                          ) : (
                            <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-1 border border-slate-900 shadow">
                              <Volume2 className="w-2.5 h-2.5 animate-bounce" />
                            </div>
                          )}
                        </div>

                        <span className="text-[11px] font-bold text-slate-300 truncate w-full text-center">
                          {voiceUser.name} {!isAiTutor && isSelf && '(You)'}
                        </span>
                        
                        <span className="text-[9px] text-slate-500">
                          {isAiTutor ? (aiIsSpeaking ? 'Speaking...' : 'Listening...') : (voiceUser.isMuted ? 'Muted' : 'Speaking...')}
                        </span>

                        {isAiTutor && (
                          <button
                            onClick={() => {
                              const query = prompt("What would you like the AI Tutor to explain verbally to the channel?");
                              if (query) handleRequestAiSpeech(query);
                            }}
                            className="mt-2 py-1 px-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-bold transition-all shadow flex items-center gap-1"
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            Speak Doubt
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* AI Voice Transcript panel */}
                {aiDisplayedSpeech && (
                  <div className="mt-3.5 p-3.5 bg-indigo-950/25 border border-indigo-500/10 rounded-xl animate-fade-in flex gap-3 items-start">
                    <div className="bg-indigo-600/15 p-1.5 rounded-lg text-indigo-400 animate-pulse flex-shrink-0">
                      <Volume2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wide">AI Tutor Speech Transcript</span>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1 font-mono">
                        {aiDisplayedSpeech}
                        {aiIsSpeaking && <span className="inline-block w-1.5 h-3 bg-indigo-400 ml-0.5 animate-pulse" />}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 flex overflow-hidden min-h-0 relative">
              {/* Left Column: Chat Conversation Feed */}
              <div className="flex-1 flex flex-col min-w-0">
                {/* Study Room Discussion Phase & AI Doubt Solver Banner */}
                <div className={`px-4 py-3 border-b flex items-center justify-between transition-all ${
                  timeLeft > 0 
                    ? 'bg-amber-950/20 border-amber-500/10 text-amber-300' 
                    : 'bg-emerald-950/20 border-emerald-500/10 text-emerald-300'
                }`}>
                  <div className="flex items-center gap-2 min-w-0">
                    {timeLeft > 0 ? (
                      <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse flex-shrink-0" />
                    ) : (
                      <div className="h-2 w-2 rounded-full bg-emerald-500 flex-shrink-0" />
                    )}
                    <span className="text-xs font-medium truncate">
                      {timeLeft > 0 
                        ? `💡 Collaborative Discussion: AI solver unlocks in ${formatTimer(timeLeft)}. Let's keep it friendly — no arguments!`
                        : '✅ AI Solver Unlocked: Ask your doubts or upload worksheets to get the answer!'
                      }
                    </span>
                  </div>
                  {timeLeft > 0 && (
                    <button
                      onClick={() => setTimeLeft(0)}
                      className="text-[10px] bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-bold transition-all flex-shrink-0"
                    >
                      Fast Forward (Skip)
                    </button>
                  )}
                </div>

                {/* Conversation list */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {loadingMessages ? (
                    <div className="h-full flex items-center justify-center">
                      <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  ) : (
                    <>
                      {messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center space-y-2">
                          <UserCheck className="w-8 h-8 text-indigo-500/40" />
                          <p className="text-xs text-slate-500">
                            This is the beginning of your conversation. Introduce yourself!
                          </p>
                        </div>
                      ) : (
                        messages.map((msg, index) => {
                          const isOwnMessage = parseInt(msg.sender_id) === parseInt(user.id);
                          const isAi = msg.sender_id === null || msg.sender_id === 0 || (msg.sender_name || msg.peer_name) === '🤖 AI Tutor';
                          return (
                            <div
                              key={msg.id || index}
                              className={`flex flex-col max-w-[85%] ${
                                isAi ? 'mx-auto items-center w-full' : isOwnMessage ? 'ml-auto items-end max-w-[70%]' : 'mr-auto items-start max-w-[70%]'
                              }`}
                            >
                              <div className="flex items-baseline gap-2 mb-1 px-1.5">
                                <span className={`text-[10px] font-bold ${isAi ? 'text-indigo-400' : 'text-slate-400'}`}>
                                  {isAi ? '🤖 AI Tutor' : isOwnMessage ? 'You' : (msg.sender_name || msg.peer_name)}
                                </span>
                                <span className="text-[8px] text-slate-600">{formatTime(msg.sent_at)}</span>
                              </div>
                              <div
                                className={`p-3 text-xs leading-relaxed ${
                                  isAi 
                                    ? 'bg-indigo-950/20 border border-indigo-500/15 text-slate-200 rounded-2xl w-full p-4 font-normal shadow-sm' 
                                    : isOwnMessage ? 'chat-bubble-outgoing' : 'chat-bubble-incoming'
                                }`}
                              >
                                {msg.message_text && <div className="whitespace-pre-wrap">{msg.message_text}</div>}
                                {msg.attachment_url && (
                                  <div className="mt-2 rounded-xl overflow-hidden border border-slate-800 bg-slate-950/40 max-w-xs shadow-inner">
                                    {['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(msg.attachment_url.split('.').pop().toLowerCase()) ? (
                                      <a href={msg.attachment_url} target="_blank" rel="noopener noreferrer" className="block relative group">
                                        <img
                                          src={msg.attachment_url}
                                          alt="Uploaded problem"
                                          className="max-h-56 w-full object-contain bg-slate-950/90 group-hover:opacity-90 transition-opacity"
                                        />
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity text-white text-[10px] font-bold">
                                          View Full Size
                                        </div>
                                      </a>
                                    ) : (
                                      <div className="p-2.5 flex items-center gap-2.5">
                                        <div className="p-2 rounded-lg bg-indigo-650 text-white flex-shrink-0">
                                          <FileText className="w-4 h-4" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="text-[10px] font-bold text-slate-200 truncate" title={msg.attachment_url.split('/').pop().substring(33)}>
                                            {msg.attachment_url.split('/').pop().substring(33) || 'Document'}
                                          </p>
                                          <span className="text-[8px] text-slate-500 uppercase font-bold tracking-wider">
                                            {msg.attachment_url.split('.').pop().toUpperCase()} Document
                                          </span>
                                        </div>
                                        <a
                                          href={msg.attachment_url}
                                          download
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-350 hover:text-slate-100 transition-colors flex-shrink-0"
                                          title="Download Document"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* End Voice Call Control Bar (only when in call) */}
                {inVoiceCall && (
                  <div className="px-4 py-2 bg-rose-950/15 border-t border-rose-500/10 flex items-center justify-between animate-fade-in">
                    <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                      Active Voice Channel
                    </span>
                    <button
                      onClick={handleToggleVoiceCall}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-extrabold transition-all shadow-md shadow-rose-600/20"
                    >
                      <PhoneOff className="w-3 h-3" />
                      Leave Voice Call
                    </button>
                  </div>
                )}

                {/* Message input box */}
                {selectedChatFile && (
                  <div className="px-4 py-2 border-t border-slate-850 bg-slate-950/30 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-slate-350 min-w-0">
                      <Paperclip className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0 animate-pulse" />
                      <span className="truncate font-semibold text-[11px]">{selectedChatFile.name}</span>
                      <span className="text-[9px] text-slate-500 flex-shrink-0">({(selectedChatFile.size / 1024).toFixed(1)} KB)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChatFile(null);
                        if (chatFileInputRef.current) chatFileInputRef.current.value = '';
                      }}
                      className="text-slate-500 hover:text-slate-350 p-1 transition-colors"
                      title="Remove file"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-800 bg-slate-950/20 flex gap-2">
                  <input
                    type="file"
                    ref={chatFileInputRef}
                    onChange={handleChatFileChange}
                    accept="image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => chatFileInputRef.current?.click()}
                    disabled={uploadingChatFile}
                    className="bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 p-2.5 rounded-xl transition-all flex items-center justify-center flex-shrink-0 disabled:opacity-50"
                    title="Upload image or document of your problem"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    disabled={uploadingChatFile}
                    placeholder={uploadingChatFile ? "Uploading your file..." : "Send a message to the group..."}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={(!newMessageText.trim() && !selectedChatFile) || uploadingChatFile}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white p-2.5 rounded-xl shadow-lg shadow-indigo-600/10 transition-all flex items-center justify-center disabled:opacity-50 min-w-[38px]"
                  >
                    {uploadingChatFile ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </div>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
            <div className="p-4 bg-slate-850 rounded-full text-indigo-500/30 border border-slate-800">
              <MessageSquare className="w-10 h-10" />
            </div>
            <div>
              <h3 className="font-bold text-slate-200">No active chat selected</h3>
              <p className="text-xs text-slate-500 mt-1">
                Select a contact on the left panel or meet new peers via the Match Dashboard.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Invite Classmate Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-scale-up">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
              <h3 className="font-bold text-slate-200 text-sm flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-indigo-400" />
                Invite Classmate to Study Group
              </h3>
              <button
                onClick={() => setShowInviteModal(false)}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-[350px] overflow-y-auto space-y-3">
              {loadingStudents ? (
                <div className="py-12 flex justify-center">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : eligibleStudents.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  <p className="font-bold text-slate-350 mb-1">No classmates available to invite</p>
                  <p className="max-w-[280px] mx-auto text-[11px] leading-relaxed text-slate-500 mt-2">
                    To invite classmates, they must be registered, connected with you as study partners, and enrolled in the subject: <span className="text-indigo-400 font-extrabold">{activeRoom.course_code}</span>.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {eligibleStudents.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-950/20 border border-slate-850 hover:border-slate-800 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-slate-850 border border-slate-700 flex items-center justify-center font-bold text-slate-350 text-xs">
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-200">{student.name}</p>
                          <p className="text-[10px] text-slate-500 truncate max-w-[200px]" title={student.study_goal}>
                            Goal: {student.study_goal || 'None'}
                          </p>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleInviteStudent(student.id)}
                        disabled={inviting}
                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold shadow-md shadow-indigo-600/10 transition-all disabled:opacity-50"
                      >
                        Invite
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-950/40 flex justify-end">
              <button
                onClick={() => setShowInviteModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
