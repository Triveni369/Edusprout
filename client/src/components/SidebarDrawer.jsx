import React, { useState, useEffect } from 'react';
import { 
  X, User, Mail, Clock, Target, BookOpen, UserPlus, 
  UserCheck, Check, Trash2, Plus, Search, Sparkles, AlertCircle
} from 'lucide-react';

export default function SidebarDrawer({ isOpen, onClose, user, token, onConnectChat, currentTheme }) {
  const [activeSection, setActiveSection] = useState('details'); // 'details', 'requests', 'directory', 'study', 'planner'
  
  // Roster lists states
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Planner states
  const [tasks, setTasks] = useState([]);
  const [newTaskText, setNewTaskText] = useState('');
  
  // Quick Study selector
  const [selectedFriend, setSelectedFriend] = useState(null);
  
  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState([]);
  const [startingImage, setStartingImage] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Fetch data depending on active section
  useEffect(() => {
    if (!isOpen) return;

    if (activeSection === 'requests') {
      fetchIncomingRequests();
    } else if (activeSection === 'directory') {
      fetchStudentDirectory();
    } else if (activeSection === 'study') {
      fetchStudentDirectory(); // We find connected friends from the directory roster
      fetchCourses();
    } else if (activeSection === 'planner') {
      fetchStudyTasks();
    }
  }, [activeSection, isOpen]);

  // Fetch incoming connection requests
  const fetchIncomingRequests = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/connections/incoming', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch incoming requests');
      setIncomingRequests(data);
    } catch (err) {
      console.error(err);
      setError('Could not load connection requests.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch student directory
  const fetchStudentDirectory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/students', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch student directory');
      setStudents(data);
    } catch (err) {
      console.error(err);
      setError('Could not load student roster.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch daily checklist tasks
  const fetchStudyTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/tasks', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch checklist planner');
      setTasks(data);
    } catch (err) {
      console.error(err);
      setError('Could not load study tasks.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await fetch('/api/courses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setCourses(data);
      }
    } catch (err) {
      console.error("Error fetching courses:", err);
    }
  };

  // Send connection request
  const handleSendRequest = async (peerId) => {
    setError('');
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
      
      // Update local roster status
      setStudents(prev => prev.map(s => 
        s.id === peerId ? { ...s, connectionStatus: 'pending_sent' } : s
      ));
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  // Accept or reject request
  const handleRespondRequest = async (requestId, action, peerId) => {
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

      // Refresh listings
      if (activeSection === 'requests') {
        fetchIncomingRequests();
      } else {
        fetchStudentDirectory();
      }
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  // Planner actions: Create task
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;

    setError('');
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ task_text: newTaskText.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add study topic');

      setTasks(prev => [data, ...prev]);
      setNewTaskText('');
    } catch (err) {
      console.error(err);
      setError('Could not create study topic.');
    }
  };

  // Planner actions: Toggle task completion
  const handleToggleTask = async (taskId, currentStatus) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ is_completed: !currentStatus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to toggle task');

      setTasks(prev => prev.map(t => 
        t.id === taskId ? { ...t, is_completed: !currentStatus } : t
      ));
    } catch (err) {
      console.error(err);
    }
  };

  // Planner actions: Delete task
  const handleDeleteTask = async (taskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete task');

      setTasks(prev => prev.filter(t => t.id !== taskId));
    } catch (err) {
      console.error(err);
    }
  };

  // Quick Study launch room creator helper
  const handleDirectChatLaunch = async (peerId) => {
    setUploading(true);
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
      if (!res.ok) throw new Error(data.error || 'Failed to launch study room');

      onClose(); // Close the drawer
      onConnectChat(data.room_id); // Open the chat room view
    } catch (err) {
      console.error(err);
      alert('Error starting study session: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  // Filter student lists by search
  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Connected friends roster
  const connectedFriends = students.filter(s => s.connectionStatus === 'accepted');

  return (
    <>
      {/* Backdrop overlay */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity duration-300 cursor-pointer"
        />
      )}

      {/* Drawer Body Panel */}
      <aside 
        className={`fixed top-0 left-0 bottom-0 z-50 w-full max-w-[380px] bg-slate-950 border-r border-slate-900 shadow-2xl flex flex-col transition-transform duration-300 ease-out transform ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${currentTheme === 'light' ? 'bg-slate-50 border-slate-200 text-slate-800' : 'text-slate-100'}`}
      >
        
        {/* Drawer Header */}
        <div className={`p-5 border-b flex items-center justify-between ${currentTheme === 'light' ? 'border-slate-200' : 'border-slate-900'}`}>
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg flex items-center justify-center shadow shadow-indigo-600/10">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base bg-gradient-to-r from-indigo-400 to-blue-400 bg-clip-text text-transparent">
              Academic Planner
            </span>
          </div>
          <button 
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-all ${
              currentTheme === 'light' 
                ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/50' 
                : 'text-slate-500 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs bar inside drawer */}
        <div className={`flex border-b text-[10px] uppercase tracking-wider font-bold overflow-x-auto whitespace-nowrap scrollbar-none ${
          currentTheme === 'light' ? 'border-slate-200 bg-slate-100/50' : 'border-slate-900 bg-slate-950/40'
        }`}>
          {[
            { id: 'details', label: 'My Stats' },
            { id: 'requests', label: 'Request Came' },
            { id: 'directory', label: 'Send Requests' },
            { id: 'study', label: 'Start Study' },
            { id: 'planner', label: 'Topics Today' }
          ].map(sec => (
            <button
              key={sec.id}
              onClick={() => {
                setActiveSection(sec.id);
                setSelectedFriend(null);
              }}
              className={`px-4 py-3 border-b-2 transition-all flex-shrink-0 ${
                activeSection === sec.id
                  ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>

        {/* Content Container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg flex items-center gap-1.5 animate-fade-in">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* ACTIVE DETAILS */}
          {activeSection === 'details' && user && (
            <div className="space-y-4 animate-fade-in">
              <div className={`p-4 rounded-xl border flex flex-col items-center text-center ${
                currentTheme === 'light' ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-900/50 border-slate-800'
              }`}>
                <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-indigo-500 to-blue-500 flex items-center justify-center text-white font-bold text-lg shadow-md mb-3">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <h4 className="font-bold text-sm">{user.name}</h4>
                <p className="text-xs text-slate-400 mt-0.5">{user.email}</p>
                <span className="text-[10px] font-bold tracking-wider uppercase bg-indigo-600/15 text-indigo-400 py-0.5 px-2 rounded-full border border-indigo-500/10 mt-3">
                  {user.role} Account
                </span>
              </div>

              {/* Preferences list */}
              <div className="space-y-3">
                <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">My Study Profile</h5>
                <div className="grid grid-cols-1 gap-2">
                  <div className={`p-3 rounded-lg border flex items-center gap-2 text-xs ${
                    currentTheme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/20 border-slate-850'
                  }`}>
                    <Clock className="w-4 h-4 text-blue-400 flex-shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-400">Schedule Preference</div>
                      <div className="font-semibold mt-0.5">{user.schedule_preference || 'Flexible'}</div>
                    </div>
                  </div>
                  <div className={`p-3 rounded-lg border flex items-center gap-2 text-xs ${
                    currentTheme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/20 border-slate-850'
                  }`}>
                    <Target className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-400">Primary Study Goal</div>
                      <div className="font-semibold mt-0.5">{user.study_goal || 'Deep Dive'}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Courses list */}
              <div className="space-y-2">
                <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">My Enrolled Subjects</h5>
                <div className="flex flex-wrap gap-1.5">
                  {user.courses && user.courses.map(course => (
                    <span 
                      key={course.id}
                      className="px-2.5 py-1 bg-indigo-500/10 text-indigo-400 text-xs font-semibold rounded-lg border border-indigo-500/20 flex items-center gap-1.5"
                    >
                      <BookOpen className="w-3 h-3" />
                      {course.course_name}
                    </span>
                  ))}
                  {(!user.courses || user.courses.length === 0) && (
                    <div className="text-xs text-slate-400 italic">No courses selected. Update in Settings.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* REQUEST CAME */}
          {activeSection === 'requests' && (
            <div className="space-y-3 animate-fade-in">
              <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Incoming Study Requests</h5>
              
              {loading && (
                <div className="py-8 flex justify-center">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}

              {!loading && incomingRequests.length === 0 && (
                <div className="text-center py-10 space-y-2">
                  <div className="text-xs text-slate-500 italic">No study requests received yet.</div>
                  <p className="text-[10px] text-slate-400 max-w-xs mx-auto leading-relaxed">
                    When other students send connection requests to collaborate, they will appear here.
                  </p>
                </div>
              )}

              {!loading && incomingRequests.map(req => (
                <div 
                  key={req.request_id} 
                  className={`p-3.5 rounded-xl border space-y-3 transition-all ${
                    currentTheme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-900/40 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-xs">{req.sender_name}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{req.sender_email}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 border-t border-slate-800/10 pt-2 grid grid-cols-2">
                    <button
                      onClick={() => handleRespondRequest(req.request_id, 'accept', req.sender_id)}
                      className="py-1.5 px-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleRespondRequest(req.request_id, 'reject', req.sender_id)}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all ${
                        currentTheme === 'light' 
                          ? 'border-slate-200 text-slate-500 hover:bg-slate-100' 
                          : 'border-slate-800 text-slate-400 hover:bg-slate-900/60'
                      }`}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* REGISTERED DIRECTORY */}
          {activeSection === 'directory' && (
            <div className="space-y-4 animate-fade-in">
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Search className="w-3.5 h-3.5" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search students..."
                  className={`w-full border rounded-xl py-2 pl-9 pr-3 text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all ${
                    currentTheme === 'light' ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-900 border-slate-800 text-slate-200'
                  }`}
                />
              </div>

              <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">People Registered in App</h5>

              {loading && (
                <div className="py-8 flex justify-center">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}

              {!loading && filteredStudents.length === 0 && (
                <div className="text-center py-10 text-xs text-slate-500 italic">No students found.</div>
              )}

              {!loading && filteredStudents.map(student => (
                <div 
                  key={student.id} 
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                    currentTheme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-900/40 border-slate-800'
                  }`}
                >
                  <div className="truncate flex-1">
                    <h4 className="font-bold text-xs truncate">{student.name}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">{student.email}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[9px] text-slate-400 font-medium">{student.schedule_preference}</span>
                      <span className="text-[9px] text-slate-400 font-medium">•</span>
                      <span className="text-[9px] text-slate-400 font-medium">{student.study_goal}</span>
                    </div>
                    {/* Render enrolled courses / subjects */}
                    {student.enrolled_courses && student.enrolled_courses.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {student.enrolled_courses.map(course => (
                          <span 
                            key={course.id} 
                            className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[8px] font-bold rounded border border-indigo-500/10"
                            title={course.course_name}
                          >
                            {course.course_code}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex-shrink-0">
                    {student.connectionStatus === 'accepted' ? (
                      <span className="p-1.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center" title="Connected">
                        <UserCheck className="w-3.5 h-3.5" />
                      </span>
                    ) : student.connectionStatus === 'pending_sent' ? (
                      <span className="text-[10px] font-bold text-slate-400 px-2.5 py-1 bg-slate-800/45 rounded-lg border border-slate-800 border-dashed" title="Request Sent">
                        Sent
                      </span>
                    ) : student.connectionStatus === 'pending_received' ? (
                      <button
                        onClick={() => handleRespondRequest(student.requestId, 'accept', student.id)}
                        className="py-1 px-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-all shadow"
                      >
                        Accept
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSendRequest(student.id)}
                        className={`p-1.5 rounded-full border transition-all flex items-center justify-center ${
                          currentTheme === 'light'
                            ? 'border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-indigo-600'
                            : 'border-slate-850 text-slate-300 hover:bg-slate-900 hover:text-indigo-400'
                        }`}
                        title="Send Connection Request"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* START GROUP STUDYING */}
          {activeSection === 'study' && (
            <div className="space-y-4 animate-fade-in">
              <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Launch Study Session</h5>
              
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Collaborate instantly with connected study peers. Click on any classmate below to open the dedicated collaboration chat room.
              </p>
              
              {loading && (
                <div className="py-8 flex justify-center">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}

              {!loading && connectedFriends.length === 0 && (
                <div className="text-center py-10 space-y-2 bg-slate-950/20 p-4 rounded-xl border border-slate-900/60">
                  <div className="text-xs text-slate-500 italic">No connected study peers found.</div>
                  <p className="text-[10px] text-slate-400 leading-relaxed max-w-[240px] mx-auto">
                    To add peers, visit the **Directory** tab or use the matching dashboard to send connection requests!
                  </p>
                </div>
              )}

              {!loading && connectedFriends.map(friend => (
                <button
                  key={friend.id}
                  onClick={() => handleDirectChatLaunch(friend.id)}
                  className={`w-full p-3.5 rounded-xl border flex items-center justify-between text-left transition-all ${
                    currentTheme === 'light' 
                      ? 'bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/10' 
                      : 'bg-slate-900/40 border-slate-800 hover:border-indigo-500 hover:bg-indigo-500/5'
                  }`}
                >
                  <div>
                    <h4 className="font-bold text-xs">{friend.name}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">{friend.email}</p>
                  </div>
                  <div className="h-6 w-6 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-[10px]">
                    →
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* TOPICS WE HAVE TO READ TODAY */}
          {activeSection === 'planner' && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Topics to Read Today</h5>
                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                  Plan your daily checklist of subjects or chapters. Cross them off as you complete them!
                </p>
              </div>

              {/* Add form */}
              <form onSubmit={handleAddTask} className="flex gap-2">
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder="e.g. Solve Maths Assignment 2"
                  className={`flex-1 border rounded-xl py-2 px-3 text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all ${
                    currentTheme === 'light' ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-900 border-slate-800 text-slate-200'
                  }`}
                />
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-xl flex items-center justify-center shadow-md transition-all flex-shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              {loading && (
                <div className="py-8 flex justify-center">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}

              {/* Tasks list */}
              <div className="space-y-2 pt-2">
                {!loading && tasks.length === 0 && (
                  <div className="text-center py-8 text-xs text-slate-500 italic">No topics added for today yet.</div>
                )}

                {!loading && tasks.map(task => (
                  <div 
                    key={task.id} 
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      task.is_completed 
                        ? (currentTheme === 'light' ? 'bg-slate-100/50 border-slate-200 opacity-60' : 'bg-slate-900/25 border-slate-900 opacity-55') 
                        : (currentTheme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/40 border-slate-850')
                    }`}
                  >
                    <button
                      onClick={() => handleToggleTask(task.id, task.is_completed)}
                      className="flex items-start text-left gap-3 flex-1 group"
                    >
                      <div className={`mt-0.5 w-4.5 h-4.5 rounded border flex items-center justify-center transition-all flex-shrink-0 ${
                        task.is_completed 
                          ? 'bg-indigo-600 border-indigo-500 text-white' 
                          : 'border-slate-700 text-transparent group-hover:border-slate-500'
                      }`}>
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span className={`text-xs font-semibold leading-relaxed ${task.is_completed ? 'line-through text-slate-500' : ''}`}>
                        {task.task_text}
                      </span>
                    </button>

                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="text-slate-500 hover:text-red-400 p-1 rounded-lg hover:bg-red-500/10 transition-all flex-shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
