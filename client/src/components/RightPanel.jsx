import React, { useState, useEffect } from 'react';
import { User, Clock, Target, BookOpen, Trash2, Plus, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function RightPanel({ user, token, currentTheme, onSelectSuggestion }) {
  const [tasks, setTasks] = useState([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch task checklist from backend
  const fetchStudyTasks = async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/tasks', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      } else {
        throw new Error('Failed to fetch tasks');
      }
    } catch (err) {
      console.error(err);
      setError('Could not load checklist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudyTasks();
  }, [token]);

  // Create a new task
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
      if (!res.ok) throw new Error(data.error || 'Failed to add task');

      setTasks((prev) => [data, ...prev]);
      setNewTaskText('');
    } catch (err) {
      console.error(err);
      setError('Could not create study task.');
    }
  };

  // Toggle task checkbox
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
      if (res.ok) {
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, is_completed: !currentStatus } : t))
        );
      }
    } catch (err) {
      console.error('Error toggling task:', err);
    }
  };

  // Delete task
  const handleDeleteTask = async (taskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
      }
    } catch (err) {
      console.error('Error deleting task:', err);
    }
  };

  // Generate study suggestions based on user subjects or goals
  const getSuggestions = () => {
    const suggestions = [
      { label: 'Explain Photosynthesis', text: 'Explain the chemical process and equation of photosynthesis 🌿' },
      { label: 'Newton\'s Laws help', text: 'Explain Newton\'s Three Laws of Motion with simple examples ⚡' },
      { label: 'Balance Chemical equation', text: 'How do you balance chemical equations? e.g. H2 + O2 = H2O 🧪' },
      { label: 'WWI Causes', text: 'Summarize the primary causes of World War I 📜' }
    ];

    if (user?.courses && user.courses.length > 0) {
      const firstCourse = user.courses[0].course_code.toUpperCase();
      if (firstCourse === 'MATHS') {
        return [
          { label: 'Pythagoras Theorem', text: 'Explain the Pythagoras Theorem. In a right triangle, base is 6 cm and height is 8 cm, solve for hypotenuse.' },
          { label: 'Solve algebraic equation', text: 'Solve step-by-step: 3x + 9 = 27' },
          { label: 'Perimeter helper', text: 'How do I calculate the perimeter and area of different shapes? 📐' }
        ];
      } else if (firstCourse === 'BIOLOGY') {
        return [
          { label: 'Plant vs Animal Cells', text: 'What are the main differences between plant and animal cells? 🧬' },
          { label: 'Photosynthesis process', text: 'Explain the chemical process and equation of photosynthesis 🌿' },
          { label: 'DNA Structure', text: 'Describe the double helix structure of DNA and its components.' }
        ];
      } else if (firstCourse === 'PHYSICS') {
        return [
          { label: 'Newton\'s Laws', text: 'Explain Newton\'s Three Laws of Motion with simple examples ⚡' },
          { label: 'Mass vs Weight', text: 'What is the physical difference between mass and weight?' },
          { label: 'State Ohm\'s Law', text: 'State Ohm\'s Law and show its mathematical formula.' }
        ];
      } else if (firstCourse === 'CHEMISTRY') {
        return [
          { label: 'Periodic Table layout', text: 'Explain how elements are organized in the periodic table 🧪' },
          { label: 'Balance H2 + O2 = H2O', text: 'Explain step by step how to balance: H2 + O2 = H2O' },
          { label: 'Acids and Bases', text: 'What are the properties of acids and bases?' }
        ];
      } else if (firstCourse === 'GEOGRAPHY') {
        return [
          { label: 'Plate Tectonics', text: 'Explain how tectonic plates cause earthquakes and volcanoes 🌋' },
          { label: 'Water Cycle stages', text: 'Summarize the stages of the water cycle.' },
          { label: 'Climate Zones', text: 'What are the major climate zones on Earth?' }
        ];
      } else if (firstCourse === 'HISTORY') {
        return [
          { label: 'WWI Causes', text: 'Summarize the primary causes of World War I 📜' },
          { label: 'Industrial Revolution', text: 'How did the Industrial Revolution change European society?' },
          { label: 'French Revolution significance', text: 'Explain the significance and outcomes of the French Revolution.' }
        ];
      }
    }
    return suggestions;
  };

  const suggestions = getSuggestions();
  const avatarLetter = user?.name ? user.name.charAt(0).toUpperCase() : '?';

  return (
    <aside className={`h-full flex flex-col border-l glass-panel transition-all duration-300 w-64 xl:w-72 overflow-y-auto ${
      currentTheme === 'light' ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-950/80 border-slate-900 text-slate-100'
    }`}>
      {/* Student Profile Card */}
      <div className={`p-5 border-b flex flex-col items-center text-center ${currentTheme === 'light' ? 'border-slate-200' : 'border-slate-900'}`}>
        <div className="h-16 w-16 rounded-full bg-gradient-to-tr from-indigo-500 to-blue-500 flex items-center justify-center text-white font-extrabold text-xl shadow-lg border border-white/10 hover:rotate-6 transition-all duration-300">
          {avatarLetter}
        </div>
        <h4 className="font-bold text-sm mt-3">{user?.name}</h4>
        <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-full">{user?.email}</p>
        <span className="text-[9px] font-bold tracking-wider uppercase bg-indigo-600/15 text-indigo-400 py-0.5 px-2.5 rounded-full border border-indigo-500/10 mt-3.5">
          {user?.role === 'teacher' ? 'Faculty Instructor' : 'Student Account'}
        </span>
      </div>

      <div className="p-4 space-y-5 flex-1">


        {/* Academic Preference info */}
        <div className="space-y-2.5">
          <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Academic Goals</h5>
          <div className="grid grid-cols-1 gap-2">
            <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-[11px] ${
              currentTheme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/20 border-slate-900'
            }`}>
              <Clock className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
              <div>
                <span className="text-[8px] text-slate-400 block -mb-0.5">Schedule Preference</span>
                <span className="font-bold">{user?.schedule_preference || 'Flexible'}</span>
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-[11px] ${
              currentTheme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/20 border-slate-900'
            }`}>
              <Target className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <div>
                <span className="text-[8px] text-slate-400 block -mb-0.5">Study Focus Goal</span>
                <span className="font-bold">{user?.study_goal || 'Deep Dive'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Enrolled subjects list */}
        <div className="space-y-2">
          <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Enrolled Subjects</h5>
          <div className="flex flex-wrap gap-1">
            {user?.courses && user.courses.map((course) => (
              <span
                key={course.id}
                className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold rounded-lg border border-indigo-500/20 flex items-center gap-1"
              >
                <BookOpen className="w-3 h-3" />
                {course.course_name}
              </span>
            ))}
            {(!user?.courses || user.courses.length === 0) && (
              <div className="text-[10px] text-slate-400 italic">No courses selected. Start a room to link.</div>
            )}
          </div>
        </div>

        {/* AI Mentor Prompts / Suggestions */}
        <div className="space-y-2">
          <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            AI Suggestions
          </h5>
          <div className="space-y-1.5">
            {suggestions.map((item, index) => (
              <button
                key={index}
                onClick={() => onSelectSuggestion(item.text)}
                className={`w-full text-left p-2.5 rounded-xl border text-[10px] leading-relaxed transition-all ${
                  currentTheme === 'light'
                    ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-indigo-600'
                    : 'bg-slate-900/30 hover:bg-slate-900/60 border-slate-900 text-slate-400 hover:text-indigo-400 hover:border-indigo-500/20'
                }`}
              >
                {item.text}
              </button>
            ))}
          </div>
        </div>

        {/* Study Stats & Checklist */}
        <div className="space-y-3 pt-2">
          <h5 className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Topics Checklist & Stats</h5>
          
          {/* Stats Badges */}
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className={`p-2 rounded-lg border ${currentTheme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/30 border-slate-900'}`}>
              <span className="block font-bold text-xs text-indigo-400">14.5h</span>
              <span className="text-[7px] text-slate-400 uppercase tracking-tight">Time This Wk</span>
            </div>
            <div className={`p-2 rounded-lg border ${currentTheme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/30 border-slate-900'}`}>
              <span className="block font-bold text-xs text-blue-400">96%</span>
              <span className="text-[7px] text-slate-400 uppercase tracking-tight">Match Quality</span>
            </div>
            <div className={`p-2 rounded-lg border ${currentTheme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/30 border-slate-900'}`}>
              <span className="block font-bold text-xs text-emerald-400">6</span>
              <span className="text-[7px] text-slate-400 uppercase tracking-tight">Active Rooms</span>
            </div>
          </div>

          {/* Interactive Checklist List */}
          <div className="space-y-2">
            {error && (
              <div className="p-2 bg-red-500/10 text-red-400 text-[9px] rounded font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Input to Add Task */}
            <form onSubmit={handleAddTask} className="flex gap-1">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="New study topic..."
                className={`flex-1 border rounded-lg px-2 py-1 text-[10px] focus:outline-none focus:border-indigo-500 ${
                  currentTheme === 'light' ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-900 border-slate-850 text-slate-100'
                }`}
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white p-1 rounded-lg flex items-center justify-center transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Checklist Items */}
            <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
              {loading && tasks.length === 0 ? (
                <div className="py-2 flex justify-center">
                  <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : tasks.length === 0 ? (
                <div className="text-[9px] text-slate-500 italic py-2 text-center">No tasks added today.</div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className={`group flex items-center justify-between p-1.5 rounded-lg border text-[10px] ${
                      currentTheme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/10 border-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={task.is_completed}
                        onChange={() => handleToggleTask(task.id, task.is_completed)}
                        className="rounded border-slate-800 focus:ring-0 text-indigo-600 cursor-pointer"
                      />
                      <span className={`truncate ${task.is_completed ? 'line-through text-slate-500' : 'font-medium'}`}>
                        {task.task_text}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-all p-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
