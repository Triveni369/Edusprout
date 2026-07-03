import React, { useState, useEffect } from 'react';
import { User, Mail, Lock, BookOpen, Clock, Target, ArrowRight, ArrowLeft, Check, Search, Shield, Eye, EyeOff } from 'lucide-react';

export default function ProfileWizard({ onComplete, onBackToLogin }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Step 1: Identity & Role
  const [role, setRole] = useState('student'); // 'student', 'teacher', 'admin'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passcode, setPasscode] = useState(''); // Admin passcode
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Step 2: Academics (Teachers only in signup)
  const [courses, setCourses] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [courseSearch, setCourseSearch] = useState('');

  // Step 3: Personal Profile Details (Students only)
  const [age, setAge] = useState('');
  const [classVal, setClassVal] = useState('');
  const [syllabus, setSyllabus] = useState('');
  const [board, setBoard] = useState('CBSE'); // 'CBSE', 'ICSE', 'State'
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [address, setAddress] = useState('');
  const [state, setState] = useState('');

  // Step 4: Habits & Goals (Students only)
  const [schedulePref, setSchedulePref] = useState('Flexible');
  const [studyGoal, setStudyGoal] = useState('Deep Dive');

  // Fetch courses from backend when arriving at Step 2 (Teacher course setup)
  useEffect(() => {
    if (step === 2 && courses.length === 0) {
      setLoading(true);
      fetch('/api/courses')
        .then((res) => {
          if (!res.ok) throw new Error('Failed to fetch courses');
          return res.json();
        })
        .then((data) => {
          setCourses(data);
          setLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setError('Could not load course list. Please try again.');
          setLoading(false);
        });
    }
  }, [step]);

  // Validation functions
  const validateStep1 = () => {
    if (!name.trim()) return 'Name is required';
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) return 'A valid email is required';
    if (!password || password.length < 6) return 'Password must be at least 6 characters';
    if (password !== confirmPassword) return 'Passwords do not match';
    if (role === 'admin' && !passcode.trim()) return 'Admin registration passcode is required';
    return null;
  };

  const validateProfileDetails = () => {
    if (!age || parseInt(age) <= 0 || isNaN(parseInt(age))) return 'Please enter a valid age';
    if (!classVal.trim()) return 'Class is required';
    if (!board) return 'Board selection is required';
    if (!syllabus.trim()) return 'Syllabus description is required';
    if (!fatherName.trim()) return 'Father name is required';
    if (!motherName.trim()) return 'Mother name is required';
    if (!address.trim()) return 'Address is required';
    if (!state.trim()) return 'State is required';
    return null;
  };

  const handleNextStep = (e) => {
    if (e) e.preventDefault();
    setError('');

    if (step === 1) {
      const err = validateStep1();
      if (err) {
        setError(err);
        return;
      }
      
      if (role === 'admin' || role === 'student') {
        handleFinalSubmit();
      } else {
        // Teachers go to Academics (step 2)
        setStep(2);
      }
    } else if (step === 2) {
      if (selectedCourses.length === 0) {
        setError('Please select at least one course you instruct.');
        return;
      }
      handleFinalSubmit();
    } else if (step === 3) {
      const err = validateProfileDetails();
      if (err) {
        setError(err);
        return;
      }
      // Students go to Habits & Goals (step 4)
      setStep(4);
    }
  };

  const handlePrevStep = () => {
    setError('');
    if (step === 3 && role === 'student') {
      setStep(1);
    } else if (step === 4) {
      setStep(3);
    } else {
      setStep((prev) => Math.max(1, prev - 1));
    }
  };

  const toggleCourse = (courseId) => {
    setSelectedCourses((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleFinalSubmit = async () => {
    setLoading(true);
    setError('');

    const registrationData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      schedule_preference: role === 'student' ? schedulePref : null,
      study_goal: role === 'student' ? studyGoal : null,
      courses: role === 'teacher' ? selectedCourses : [],
      passcode: role === 'admin' ? passcode : null,
      age: null,
      class: null,
      syllabus: null,
      board: null,
      father_name: null,
      mother_name: null,
      address: null,
      state: null,
    };

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registrationData),
      });

      let responseText = '';
      try {
        responseText = await res.text();
      } catch (readErr) {
        throw new Error('Failed to read response from server.');
      }

      let data = {};
      try {
        data = JSON.parse(responseText);
      } catch (jsonErr) {
        console.error('Non-JSON response received:', responseText);
        throw new Error(`Server error: ${responseText.substring(0, 150)}`);
      }

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      onComplete(data.token, data.user);
    } catch (err) {
      console.error(err);
      setError(err.message || 'An error occurred during signup.');
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = courses.filter(
    (c) =>
      (c.course_code || c.courseCode || '').toLowerCase().includes(courseSearch.toLowerCase()) ||
      (c.course_name || c.courseName || '').toLowerCase().includes(courseSearch.toLowerCase())
  );

  return (
    <div className="w-full max-w-xl mx-auto glass-panel rounded-2xl p-8 shadow-2xl border border-slate-800 animate-fade-in">
      
      {/* Progress Node Indicators */}
      {role !== 'admin' && role !== 'student' && (
        <div className="flex items-center justify-between mb-8 relative">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-800 -translate-y-1/2 z-0" />
          <div
            className="absolute top-1/2 left-0 h-0.5 bg-indigo-500 -translate-y-1/2 z-0 transition-all duration-300"
            style={{ 
              width: role === 'student'
                ? (step === 3 ? '50%' : step === 4 ? '100%' : '0%')
                : (step === 2 ? '100%' : '0%')
            }}
          />
          
          {/* Step 1 Node */}
          <div className="z-10 flex flex-col items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 bg-indigo-600 text-white shadow-lg shadow-indigo-600/30`}
            >
              {step > 1 ? <Check className="w-5 h-5" /> : '1'}
            </div>
            <span className="text-xs mt-2 font-medium text-indigo-400">Identity</span>
          </div>

          {role === 'student' ? (
            <>
              {/* Step 2 Node: Profile Setup */}
              <div className="z-10 flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 ${
                    step >= 3 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {step > 3 ? <Check className="w-5 h-5" /> : '2'}
                </div>
                <span className={`text-xs mt-2 font-medium ${step >= 3 ? 'text-indigo-400' : 'text-slate-500'}`}>Profile Setup</span>
              </div>

              {/* Step 3 Node: Habits & Goals */}
              <div className="z-10 flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 ${
                    step === 4 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  3
                </div>
                <span className={`text-xs mt-2 font-medium ${step === 4 ? 'text-indigo-400' : 'text-slate-500'}`}>Habits & Goals</span>
              </div>
            </>
          ) : (
            /* Step 2 Node for Teachers: Academics */
            <div className="z-10 flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 ${
                  step === 2 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-800 text-slate-400'
                }`}
              >
                2
              </div>
              <span className={`text-xs mt-2 font-medium ${step === 2 ? 'text-indigo-400' : 'text-slate-500'}`}>Academics</span>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium">
          {error}
        </div>
      )}

      {/* STEP 1: CREDENTIAL DETAILS */}
      {step === 1 && (
        <form onSubmit={handleNextStep} className="space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-100">Create Account</h2>
            <p className="text-sm text-slate-400 mt-1">Get started by filling out your signup details.</p>
          </div>



          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sarah Smith"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sarah.smith@university.edu"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-350"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Confirm Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-355"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>


          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 px-4 rounded-xl font-bold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all mt-8 text-sm"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                Complete Signup
                <Check className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-500 mt-4">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onBackToLogin}
              className="text-indigo-400 hover:text-indigo-300 font-bold focus:outline-none"
            >
              Sign In
            </button>
          </p>
        </form>
      )}

      {/* STEP 2: ACADEMICS (TEACHERS ONLY) */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-100">
              Courses You Instruct
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Select classes you instruct to view rosters and monitor study groups.
            </p>
          </div>

          <div className="relative mb-4">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
              placeholder="Search classes (e.g. CS101, MATH201)..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-9 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
            />
          </div>

          {loading ? (
            <div className="py-12 flex justify-center items-center">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
              {filteredCourses.map((course) => {
                const isSelected = selectedCourses.includes(course.id);
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => toggleCourse(course.id)}
                    className={`flex items-start text-left p-3.5 rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-300 shadow-md shadow-indigo-600/5'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <BookOpen className={`w-4 h-4 mr-2.5 mt-0.5 flex-shrink-0 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                    <div>
                      <div className="font-bold text-xs uppercase tracking-wider">{course.course_code || course.courseCode}</div>
                      <div className="text-xs font-semibold truncate max-w-[150px]">{course.course_name || course.courseName}</div>
                    </div>
                  </button>
                );
              })}
              {filteredCourses.length === 0 && (
                <div className="col-span-2 text-center py-8 text-slate-500 text-sm">No courses found matching "{courseSearch}"</div>
              )}
            </div>
          )}

          <div className="flex gap-4 mt-8">
            <button
              onClick={handlePrevStep}
              className="flex-1 flex items-center justify-center gap-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/40 text-slate-300 py-3.5 px-4 rounded-xl font-semibold transition-all text-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <button
              onClick={handleNextStep}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 px-4 rounded-xl font-bold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all text-xs disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  Complete Instructor Setup
                  <Check className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: STUDENT PROFILE DETAILS */}
      {step === 3 && (
        <form onSubmit={handleNextStep} className="space-y-4">
          <div className="text-center">
            <h2 className="text-xl font-bold text-slate-100">Personal & Academic Setup</h2>
            <p className="text-xs text-slate-400 mt-1">Please provide the details to setup your student profile.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[360px] overflow-y-auto pr-1 py-1">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="16"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Class / Grade</label>
              <input
                type="text"
                value={classVal}
                onChange={(e) => setClassVal(e.target.value)}
                placeholder="Class 10"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Education Board</label>
              <select
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
              >
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="State">State Board</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Syllabus</label>
              <input
                type="text"
                value={syllabus}
                onChange={(e) => setSyllabus(e.target.value)}
                placeholder="CBSE 2026 Core"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Father's Name</label>
              <input
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="Father's Full Name"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Mother's Name</label>
              <input
                type="text"
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                placeholder="Mother's Full Name"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">State</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Andhra Pradesh"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Address</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter complete address..."
                rows="2"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                required
              />
            </div>
          </div>

          <div className="flex gap-4 mt-6">
            <button
              type="button"
              onClick={handlePrevStep}
              className="flex-1 flex items-center justify-center gap-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/40 text-slate-300 py-3.5 px-4 rounded-xl font-semibold transition-all text-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 px-4 rounded-xl font-bold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all text-xs"
            >
              Continue Habits
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* STEP 4: HABITS & GOALS */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-100">Study Habits</h2>
            <p className="text-sm text-slate-400 mt-1">Refine your study behaviors to locate optimal study partners.</p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-400" />
                Daily Schedule Preference
              </label>
              <div className="grid grid-cols-3 gap-3">
                {['Morning Person', 'Night Owl', 'Flexible'].map((pref) => {
                  const isSelected = schedulePref === pref;
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => setSchedulePref(pref)}
                      className={`py-3 px-2 rounded-xl text-center border text-xs font-semibold transition-all ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                      }`}
                    >
                      {pref}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-indigo-400" />
                Primary Study Goal
              </label>
              <div className="grid grid-cols-3 gap-3">
                {['Exam Prep', 'Homework Help', 'Deep Dive'].map((goal) => {
                  const isSelected = studyGoal === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => setStudyGoal(goal)}
                      className={`py-3 px-2 rounded-xl text-center border text-xs font-semibold transition-all ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                      }`}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex gap-4 mt-8">
            <button
              onClick={handlePrevStep}
              className="flex-1 flex items-center justify-center gap-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/40 text-slate-300 py-3.5 px-4 rounded-xl font-semibold transition-all text-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <button
              onClick={handleFinalSubmit}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white py-3.5 px-4 rounded-xl font-bold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all text-xs disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  Complete Signup
                  <Check className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
