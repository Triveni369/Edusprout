import React, { useState, useEffect } from 'react';
import { Shield, Users, BookOpen, MessageSquare, UserMinus, Plus, Trash2, CheckCircle, AlertTriangle } from 'lucide-react';

export default function AdminDashboard({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add course states
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseName, setNewCourseName] = useState('');
  const [courseAdding, setCourseAdding] = useState(false);
  const [courseSuccess, setCourseSuccess] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  const fetchAdminData = async () => {
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to fetch admin dashboard');
      setData(resData);
    } catch (err) {
      console.error(err);
      setError('Could not load administrative details. Make sure database migrations are seed-active.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCourse = async (e) => {
    e.preventDefault();
    if (!newCourseCode.trim() || !newCourseName.trim()) return;

    setCourseAdding(true);
    setCourseSuccess('');

    try {
      const res = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          course_code: newCourseCode.trim().toUpperCase(),
          course_name: newCourseName.trim(),
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to add course');

      setCourseSuccess(`Course ${resData.course_code} created successfully!`);
      setNewCourseCode('');
      setNewCourseName('');
      
      // Refresh statistics & course listings
      fetchAdminData();
    } catch (err) {
      console.error(err);
      alert('Error creating course: ' + err.message);
    } finally {
      setCourseAdding(false);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!confirm(`Are you absolutely sure you want to delete user "${userName}"? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to delete user');

      alert(resData.message || 'User deleted successfully.');
      fetchAdminData();
    } catch (err) {
      console.error(err);
      alert('Error deleting user: ' + err.message);
    }
  };

  const handleDeleteCourse = async (courseId, courseCode) => {
    if (!confirm(`Delete course "${courseCode}"? Warning: This will delete all student matches and chats associated with this course.`)) return;

    try {
      const res = await fetch(`/api/admin/courses/${courseId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to delete course');

      alert(resData.message || 'Course deleted successfully.');
      fetchAdminData();
    } catch (err) {
      console.error(err);
      alert('Error deleting course: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col justify-center items-center gap-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm">Entering admin command deck...</p>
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
        <h1 className="text-3xl font-extrabold text-slate-100 flex items-center gap-2">
          Admin Portal
          <Shield className="w-6 h-6 text-indigo-400 fill-indigo-400/20" />
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Complete dashboard command for student matching, logs, and database course records.
        </p>
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="glass-card rounded-2xl p-5 flex items-center gap-3.5">
          <div className="bg-indigo-500/10 p-3 rounded-xl text-indigo-400 border border-indigo-500/10">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-100">{data.stats.students}</div>
            <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Total Students</div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center gap-3.5">
          <div className="bg-blue-500/10 p-3 rounded-xl text-blue-400 border border-blue-500/10">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-100">{data.stats.teachers}</div>
            <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Instructors</div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center gap-3.5">
          <div className="bg-emerald-500/10 p-3 rounded-xl text-emerald-400 border border-emerald-500/10">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-100">{data.stats.courses}</div>
            <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Classes</div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center gap-3.5">
          <div className="bg-yellow-500/10 p-3 rounded-xl text-yellow-400 border border-yellow-500/10">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-100">{data.stats.messages}</div>
            <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Messages Logged</div>
          </div>
        </div>
      </div>

      {/* Main split management views */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 cols: User Registry */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-slate-200 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            User Registry
          </h2>

          <div className="glass-panel rounded-2xl border border-slate-800 p-6 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 pb-3">
                    <th className="pb-3 font-bold uppercase tracking-wider">User Details</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Email Address</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Role</th>
                    <th className="pb-3 font-bold uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 text-slate-300">
                  {data.users.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-900/10">
                      <td className="py-3">
                        <div className="font-semibold text-slate-200">{item.name}</div>
                        {item.role === 'student' && (
                          <div className="text-[10px] text-slate-500">
                            {item.schedule_preference} • {item.study_goal}
                          </div>
                        )}
                      </td>
                      <td className="py-3 text-slate-400">{item.email}</td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                            item.role === 'admin'
                              ? 'bg-red-500/10 border-red-500/20 text-red-400'
                              : item.role === 'teacher'
                              ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          }`}
                        >
                          {item.role}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {item.role !== 'admin' ? (
                          <button
                            onClick={() => handleDeleteUser(item.id, item.name)}
                            className="p-1.5 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 rounded-lg text-slate-500 hover:text-red-400 transition-all"
                            title="Delete User"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-600 font-semibold px-2">Protected</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 1 col: Course admin panel */}
        <div className="space-y-6">
          
          {/* Add Course Console */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-400" />
              Register Course
            </h2>

            {courseSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" />
                {courseSuccess}
              </div>
            )}

            <form onSubmit={handleAddCourse} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Course Code</label>
                <input
                  type="text"
                  value={newCourseCode}
                  onChange={(e) => setNewCourseCode(e.target.value)}
                  placeholder="E.g., CS101"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Course Name</label>
                <input
                  type="text"
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  placeholder="E.g., Introduction to Computer Science"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={courseAdding || !newCourseCode.trim() || !newCourseName.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/10 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {courseAdding ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    Register Course
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Database Courses list */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              Classes Directory
            </h2>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {data.courses.map((course) => (
                <div
                  key={course.id}
                  className="p-3 bg-slate-950/40 rounded-xl border border-slate-800/80 flex items-center justify-between"
                >
                  <div className="space-y-0.5 max-w-[70%]">
                    <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[8px] font-bold border border-indigo-500/20 rounded">
                      {course.course_code}
                    </span>
                    <h4 className="font-semibold text-xs text-slate-300 truncate" title={course.course_name}>
                      {course.course_name}
                    </h4>
                    <p className="text-[9px] text-slate-500 font-medium">
                      Enrolled: {course.student_count} • Instructors: {course.teacher_count}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteCourse(course.id, course.course_code)}
                    className="p-2 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 text-slate-500 hover:text-red-400 rounded-lg transition-all"
                    title="Remove Class"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
