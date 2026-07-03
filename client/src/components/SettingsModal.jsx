import React, { useState, useEffect } from 'react';
import { Sun, Moon, Shield, BookOpen, Clock, Target, CheckCircle, X, Save, User } from 'lucide-react';

export default function SettingsModal({ user, token, theme, onThemeChange, onClose, onUpdateUser }) {
  const [activeTab, setActiveTab] = useState('appearance'); // 'appearance', 'profile', 'preferences'
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Course management states
  const [allCourses, setAllCourses] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [schedulePref, setSchedulePref] = useState('');
  const [studyGoal, setStudyGoal] = useState('');

  // Personal profile states
  const [profileName, setProfileName] = useState('');
  const [profileClass, setProfileClass] = useState('');
  const [profileSyllabus, setProfileSyllabus] = useState('');
  const [profileBoard, setProfileBoard] = useState('CBSE');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileState, setProfileState] = useState('');

  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfileClass(user.class || '');
      setProfileSyllabus(user.syllabus || '');
      setProfileBoard(user.board || 'CBSE');
      setProfileAddress(user.address || '');
      setProfileState(user.state || '');

      setSelectedCourses(user.courses ? user.courses.map(c => c.id) : []);
      setSchedulePref(user.schedule_preference || 'Morning Person');
      setStudyGoal(user.study_goal || 'Exam Prep');
    }
  }, [user]);

  useEffect(() => {
    if ((activeTab === 'preferences' || activeTab === 'profile') && allCourses.length === 0 && user?.role !== 'admin') {
      fetch('/api/courses')
        .then(res => res.json())
        .then(data => setAllCourses(data))
        .catch(err => console.error('Error fetching courses:', err));
    }
  }, [activeTab]);

  const toggleCourse = (courseId) => {
    setSelectedCourses(prev =>
      prev.includes(courseId)
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (user?.role === 'student') {
      if (!profileClass.trim()) {
        setErrorMsg('Class is required');
        setLoading(false);
        return;
      }
    }

    try {
      const res = await fetch('/api/user/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profileName,
          class: profileClass,
          syllabus: profileSyllabus,
          board: profileBoard,
          address: profileAddress,
          state: profileState,
          schedule_preference: schedulePref,
          study_goal: studyGoal,
          courses: selectedCourses
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile details');

      setSuccessMsg('Profile details saved successfully!');
      
      const updatedCoursesList = allCourses.filter(c => selectedCourses.includes(c.id));
      const updatedUser = {
        ...user,
        name: profileName,
        class: profileClass,
        syllabus: profileSyllabus,
        board: profileBoard,
        address: profileAddress,
        state: profileState,
        courses: updatedCoursesList.length > 0 ? updatedCoursesList : user.courses
      };
      
      localStorage.setItem('user', JSON.stringify(updatedUser));
      onUpdateUser(updatedUser);

      setTimeout(() => {
        setSuccessMsg('');
      }, 2000);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Error saving profile details');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/user/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profileName,
          class: profileClass,
          syllabus: profileSyllabus,
          board: profileBoard,
          address: profileAddress,
          state: profileState,
          schedule_preference: schedulePref,
          study_goal: studyGoal,
          courses: selectedCourses,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update preferences');

      setSuccessMsg('Preferences saved successfully!');
      
      const updatedCoursesList = allCourses.filter(c => selectedCourses.includes(c.id));
      const updatedUser = {
        ...user,
        schedule_preference: schedulePref,
        study_goal: studyGoal,
        courses: updatedCoursesList
      };
      
      localStorage.setItem('user', JSON.stringify(updatedUser));
      onUpdateUser(updatedUser);

      setTimeout(() => {
        setSuccessMsg('');
      }, 2000);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Error saving changes');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-lg glass-panel rounded-2xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-100">Settings</h3>
            <p className="text-xs text-slate-500">Configure theme preferences and credentials</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1 hover:bg-slate-800 rounded-lg transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800/80 bg-slate-950/20 flex-shrink-0">
          <button
            onClick={() => { setActiveTab('appearance'); setErrorMsg(''); setSuccessMsg(''); }}
            className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-all ${
              activeTab === 'appearance'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Appearance
          </button>
          {user?.role !== 'admin' && (
            <>
              {user?.role !== 'student' && (
                <button
                  onClick={() => { setActiveTab('profile'); setErrorMsg(''); setSuccessMsg(''); }}
                  className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-all ${
                    activeTab === 'profile'
                      ? 'border-indigo-500 text-indigo-400'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Profile Details
                </button>
              )}
              <button
                onClick={() => { setActiveTab('preferences'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-all ${
                  activeTab === 'preferences'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Academic Preferences
              </button>
            </>
          )}
        </div>

        {/* Tab Contents */}
        <div className="p-6 flex-1 overflow-y-auto min-h-0 space-y-6">
          {successMsg && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs">
              {errorMsg}
            </div>
          )}

          {/* APPEARANCE TAB */}
          {activeTab === 'appearance' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">System Theme</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => onThemeChange('light')}
                    className={`py-1.5 px-3 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                      theme === 'light'
                        ? 'bg-indigo-650 border-indigo-500 text-white shadow shadow-indigo-600/20'
                        : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-355'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Light Theme</span>
                  </button>
                  <button
                    onClick={() => onThemeChange('dark')}
                    className={`py-1.5 px-3 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                      theme === 'dark'
                        ? 'bg-indigo-650 border-indigo-500 text-white shadow shadow-indigo-600/20'
                        : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-355'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Dark Theme</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PROFILE DETAILS TAB */}
          {activeTab === 'profile' && user && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                  required
                />
              </div>

              {user.role === 'student' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Class / Grade</label>
                    <input
                      type="text"
                      value={profileClass}
                      onChange={(e) => setProfileClass(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Board</label>
                    <select
                      value={profileBoard}
                      onChange={(e) => setProfileBoard(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                    >
                      <option value="CBSE">CBSE</option>
                      <option value="ICSE">ICSE</option>
                      <option value="State">State Board</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Syllabus</label>
                    <input
                      type="text"
                      value={profileSyllabus}
                      onChange={(e) => setProfileSyllabus(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">State</label>
                    <input
                      type="text"
                      value={profileState}
                      onChange={(e) => setProfileState(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Address</label>
                    <textarea
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      rows="2"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl font-bold shadow-md transition-all flex items-center justify-center gap-1.5 text-xs disabled:opacity-50 mt-4"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    Save Profile Details
                  </>
                )}
              </button>
            </form>
          )}

          {/* ACADEMIC PREFERENCES TAB */}
          {activeTab === 'preferences' && user?.role !== 'admin' && (
            <form onSubmit={handleSavePreferences} className="space-y-6">
              
              {/* Student specific habits edit */}
              {user.role === 'student' && (
                <div className="space-y-4 pt-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" />
                      Schedule Preference
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Morning Person', 'Night Owl', 'Flexible'].map(pref => (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => setSchedulePref(pref)}
                          className={`py-2 px-1 text-center border rounded-lg text-[10px] font-semibold transition-all ${
                            schedulePref === pref
                              ? 'bg-indigo-600 border-indigo-500 text-white'
                              : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          {pref}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-indigo-400" />
                      Study Goal
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Exam Prep', 'Homework Help', 'Deep Dive'].map(goal => (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => setStudyGoal(goal)}
                          className={`py-2 px-1 text-center border rounded-lg text-[10px] font-semibold transition-all ${
                            studyGoal === goal
                              ? 'bg-indigo-600 border-indigo-500 text-white'
                              : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          {goal}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Subject Enrollment Checklist */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                      Select Enrolled Subjects
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                      {allCourses.map((course) => {
                        const isSelected = selectedCourses.includes(course.id);
                        return (
                          <button
                            key={course.id}
                            type="button"
                            onClick={() => toggleCourse(course.id)}
                            className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                              isSelected
                                ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-300 shadow-md'
                                : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            <span className="font-semibold text-[11px] truncate">{course.course_name || course.courseName}</span>
                            <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[9px] border border-indigo-500/20 font-bold rounded">
                              {course.course_code || course.courseCode}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || (user.role === 'teacher' && selectedCourses.length === 0)}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold shadow-md transition-all flex items-center justify-center gap-1.5 text-xs disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Preferences
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/20 flex justify-end flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/40 text-slate-300 rounded-lg text-xs font-semibold transition-all"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
