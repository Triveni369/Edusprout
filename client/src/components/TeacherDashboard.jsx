import React, { useState, useEffect } from 'react';
import { BookOpen, Users, MessageSquare, Megaphone, CheckCircle, GraduationCap, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

export default function TeacherDashboard({ user, token, onOpenChatRoom }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Broadcast states
  const [selectedBroadcastCourse, setSelectedBroadcastCourse] = useState('');
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastSuccess, setBroadcastSuccess] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);

  // Active Chats monitor states
  const [chats, setChats] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);

  // Roster collapsible sections
  const [expandedCourses, setExpandedCourses] = useState({});

  useEffect(() => {
    fetchDashboardData();
    fetchActiveChats();
  }, [token]);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/teacher/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to fetch dashboard data');
      setData(resData);
      
      // Auto-expand first course roster
      if (resData.courses && resData.courses.length > 0) {
        setExpandedCourses({ [resData.courses[0].id]: true });
        setSelectedBroadcastCourse(resData.courses[0].id.toString());
      }
    } catch (err) {
      console.error(err);
      setError('Could not load teacher dashboard. Make sure database setup has been executed.');
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveChats = async () => {
    try {
      const res = await fetch('/api/chat-rooms', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const chatData = await res.json();
      if (!res.ok) throw new Error(chatData.error || 'Failed to load chats');
      setChats(chatData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingChats(false);
    }
  };

  const handleBroadcastSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBroadcastCourse || !broadcastText.trim()) return;

    setBroadcasting(true);
    setBroadcastSuccess('');
    
    try {
      const res = await fetch('/api/teacher/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courseId: parseInt(selectedBroadcastCourse),
          messageText: broadcastText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Broadcast failed');
      
      setBroadcastSuccess(`Successfully sent announcement to all class chat rooms!`);
      setBroadcastText('');
      
      // Refresh chats lists to show the last message update
      fetchActiveChats();
    } catch (err) {
      console.error(err);
      alert('Error broadcasting: ' + err.message);
    } finally {
      setBroadcasting(false);
    }
  };

  const toggleCourseRoster = (courseId) => {
    setExpandedCourses((prev) => ({ ...prev, [courseId]: !prev[courseId] }));
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col justify-center items-center gap-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm">Loading course portals...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl max-w-xl mx-auto">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100">Teacher Portal</h1>
        <p className="text-sm text-slate-400 mt-1">
          Instructing {data.stats.coursesCount} courses with {data.stats.studentsCount} active students.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="glass-card rounded-2xl p-6 flex items-center gap-4">
          <div className="bg-indigo-500/10 p-3.5 rounded-xl text-indigo-400 border border-indigo-500/10">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{data.stats.coursesCount}</div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Courses Instructed</div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6 flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3.5 rounded-xl text-emerald-400 border border-emerald-500/10">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{data.stats.studentsCount}</div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Enrolled Students</div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6 flex items-center gap-4">
          <div className="bg-blue-500/10 p-3.5 rounded-xl text-blue-400 border border-blue-500/10">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">{data.stats.chatRoomsCount}</div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active Study Groups</div>
          </div>
        </div>
      </div>

      {/* Roster & Interaction split panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 cols: Course Rosters */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-slate-200 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-400" />
            Class Rosters
          </h2>

          <div className="space-y-3">
            {data.courses.map((course) => {
              const isOpen = expandedCourses[course.id];
              const courseStudents = data.students.filter((s) => s.course_code === course.course_code);
              return (
                <div key={course.id} className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
                  {/* Collapsible Header */}
                  <button
                    onClick={() => toggleCourseRoster(course.id)}
                    className="w-full flex items-center justify-between p-5 bg-slate-900/30 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 bg-indigo-600/20 text-indigo-400 text-xs font-bold border border-indigo-500/30 rounded-lg">
                        {course.course_code}
                      </span>
                      <div>
                        <h3 className="font-bold text-sm text-slate-200">{course.course_name}</h3>
                        <p className="text-[10px] text-slate-500 font-medium">{courseStudents.length} students enrolled</p>
                      </div>
                    </div>
                    {isOpen ? <ChevronUp className="w-5 h-5 text-slate-500" /> : <ChevronDown className="w-5 h-5 text-slate-500" />}
                  </button>

                  {/* List of enrolled students */}
                  {isOpen && (
                    <div className="border-t border-slate-800/80 p-4 bg-slate-950/20">
                      {courseStudents.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4 text-center">No students registered in this class yet.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-slate-800/60 text-slate-400">
                                <th className="pb-2.5 font-bold uppercase tracking-wider">Student Name</th>
                                <th className="pb-2.5 font-bold uppercase tracking-wider">Email</th>
                                <th className="pb-2.5 font-bold uppercase tracking-wider">Schedule</th>
                                <th className="pb-2.5 font-bold uppercase tracking-wider">Study Goal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/40 text-slate-300">
                              {courseStudents.map((student) => (
                                <tr key={student.id} className="hover:bg-slate-900/20">
                                  <td className="py-3 font-semibold text-slate-200">{student.name}</td>
                                  <td className="py-3 text-slate-400">{student.email}</td>
                                  <td className="py-3">
                                    <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] border border-blue-500/10">
                                      {student.schedule_preference}
                                    </span>
                                  </td>
                                  <td className="py-3">
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] border border-emerald-500/10">
                                      {student.study_goal}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 1 col: Announcements & active chats watcher */}
        <div className="space-y-6">
          {/* Announcement Block */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-indigo-400" />
              Class Announcements
            </h2>
            <p className="text-xs text-slate-500">
              Broadcasting alerts places an announcement header inside all student chat rooms created for that course.
            </p>

            {broadcastSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                {broadcastSuccess}
              </div>
            )}

            <form onSubmit={handleBroadcastSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Target Class</label>
                <select
                  value={selectedBroadcastCourse}
                  onChange={(e) => setSelectedBroadcastCourse(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="" disabled>Select course</option>
                  {data.courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.course_code} - {course.course_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Message Alert</label>
                <textarea
                  value={broadcastText}
                  onChange={(e) => setBroadcastText(e.target.value)}
                  placeholder="E.g., Reminder: Exam 1 is tomorrow at 9 AM in Room 304. Bring a calculator."
                  rows="3"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 placeholder-slate-600 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={broadcasting || !broadcastText.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/10 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {broadcasting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Megaphone className="w-3.5 h-3.5" />
                    Broadcast Alert
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Chat Watcher Block */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              Active Chats Watcher
            </h2>
            <p className="text-xs text-slate-500">
              Observe and join active student group chats for the courses you instruct.
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {loadingChats ? (
                <div className="py-6 flex justify-center">
                  <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : chats.length === 0 ? (
                <div className="text-center py-6 text-slate-600 text-xs">No active chats in your courses.</div>
              ) : (
                chats.map((chat) => (
                  <div
                    key={chat.room_id}
                    className="p-3 bg-slate-950/40 rounded-xl border border-slate-800/80 flex items-center justify-between"
                  >
                    <div className="space-y-0.5 max-w-[70%]">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[8px] font-bold border border-indigo-500/20 rounded">
                          {chat.course_code}
                        </span>
                      </div>
                      <h4 className="font-semibold text-xs text-slate-300 truncate" title={chat.peer_name}>
                        {chat.peer_name}
                      </h4>
                      <p className="text-[9px] text-slate-500 truncate">{chat.last_message || 'No messages'}</p>
                    </div>
                    <button
                      onClick={() => onOpenChatRoom(chat.room_id)}
                      className="p-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-lg transition-all border border-indigo-500/10"
                      title="Observe Room"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
