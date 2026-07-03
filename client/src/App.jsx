import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import ProfileWizard from './components/ProfileWizard.jsx';
import MatchDashboard from './components/MatchDashboard.jsx';
import ChatInterface from './components/ChatInterface.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import SidebarDrawer from './components/SidebarDrawer.jsx';
import AIDoubtSolver from './components/AIDoubtSolver.jsx';
import LeftPanel from './components/LeftPanel.jsx';
import RightPanel from './components/RightPanel.jsx';
import { LogIn, BookOpen, Mail, Lock, Shield, UserPlus, ArrowLeft, KeyRound, CheckCircle, Eye, EyeOff, Users, MessageSquare, Sparkles, Settings, LogOut, Calendar } from 'lucide-react';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('login'); // 'login', 'wizard', 'dashboard', 'chat', 'forgot-password', 'reset-password'
  const [activeChatRoomId, setActiveChatRoomId] = useState(null);
  const [initialDoubtQuery, setInitialDoubtQuery] = useState('');
  
  // Theme & settings states
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Login states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot password states
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  // Reset password states
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Theme effect toggler
  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Sync session state on mount & parse query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const resetToken = params.get('token');
    const resetEmail = params.get('email');

    if (action === 'reset-password' && resetToken && resetEmail) {
      setCurrentView('reset-password');
      setRecoveryEmail(resetEmail);
      setRecoveryToken(resetToken);
      return;
    }

    if (token) {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          // Verify if this user session is still valid in the database (in case records were cleared)
          fetch('/api/students', {
            headers: { Authorization: `Bearer ${token}` }
          }).then(res => {
            if (res.status === 401 || res.status === 404) {
              handleLogout();
            } else {
              setUser(parsedUser);
              setCurrentView('dashboard');
            }
          }).catch(() => {
            // Keep local session if there's a temporary network mismatch
            setUser(parsedUser);
            setCurrentView('dashboard');
          });
        } catch (e) {
          handleLogout();
        }
      } else {
        handleLogout();
      }
    } else {
      setCurrentView('login');
    }
  }, [token]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Please enter email and password');
      return;
    }

    setLoading(true);
    setLoginError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim().toLowerCase(), password: loginPassword }),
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
        throw new Error(`Server error: ${responseText.substring(0, 150)}`);
      }

      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setCurrentView('dashboard');
    } catch (err) {
      console.error(err);
      setLoginError(err.message || 'An error occurred. Check backend server.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setForgotError('Please enter your email address');
      return;
    }

    setForgotLoading(true);
    setForgotError('');
    setForgotSuccess('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });

      let data = {};
      try {
        data = await res.json();
      } catch (jsonErr) {
        data = { error: 'Invalid server response' };
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to request password reset');
      }

      setForgotSuccess(data.message);
    } catch (err) {
      console.error(err);
      setForgotError(err.message || 'Error executing password reset request');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      setResetError('Please fill out all fields');
      return;
    }

    if (newPassword.length < 6) {
      setResetError('Password must be at least 6 characters long');
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match');
      return;
    }

    setResetLoading(true);
    setResetError('');
    setResetSuccess('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: recoveryEmail,
          token: recoveryToken,
          newPassword: newPassword,
        }),
      });

      let data = {};
      try {
        data = await res.json();
      } catch (jsonErr) {
        data = { error: 'Invalid server response' };
      }

      if (!res.ok) {
        throw new Error(data.error || 'Reset failed');
      }

      setResetSuccess('Password reset successfully! Redirecting to login...');
      setTimeout(() => {
        window.location.href = window.location.origin + window.location.pathname;
      }, 2500);
    } catch (err) {
      console.error(err);
      setResetError(err.message || 'Error resetting password');
    } finally {
      setResetLoading(false);
    }
  };

  const handleRegistrationComplete = (newToken, newUser) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setCurrentView('login');
    setActiveChatRoomId(null);
  };

  const handleConnectChat = (roomId) => {
    setActiveChatRoomId(roomId);
    setCurrentView('chat');
  };

  const isNavVisible = currentView !== 'login' && currentView !== 'wizard' && currentView !== 'forgot-password' && currentView !== 'reset-password';
  const isFormView = currentView === 'login' || currentView === 'forgot-password' || currentView === 'reset-password';
  const isWorkspaceView = user && currentView !== 'wizard' && !isFormView;

  return (
    <div className={`flex flex-col min-h-screen ${isWorkspaceView ? 'h-screen overflow-hidden' : ''}`}>
      {/* Header Navbar - Visible only on mobile when workspace is active */}
      {isNavVisible && (
        <div className={isWorkspaceView ? 'lg:hidden flex-shrink-0' : 'flex-shrink-0'}>
          <Navbar
            user={user}
            currentView={currentView}
            onViewChange={(view) => {
              setCurrentView(view);
              if (view !== 'chat') setActiveChatRoomId(null);
            }}
            onLogout={handleLogout}
            onSettingsOpen={() => setSettingsOpen(true)}
            onMenuOpen={() => setDrawerOpen(true)}
          />
        </div>
      )}

      {/* Sidebar Drawer Menu for Student (Mobile or explicit menu trigger) */}
      {user && (
        <SidebarDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          user={user}
          token={token}
          onConnectChat={handleConnectChat}
          currentTheme={theme}
        />
      )}

      {isWorkspaceView ? (
        /* PERSISTENT 3-PANEL LAYOUT CONTAINER (DESKTOP) */
        <div className="flex-1 flex overflow-hidden w-full">
          
          {/* Left Panel Sidebar */}
          <div className="hidden lg:block h-full flex-shrink-0">
            <LeftPanel
              user={user}
              token={token}
              currentView={currentView}
              onViewChange={(view) => {
                setCurrentView(view);
                if (view !== 'chat') setActiveChatRoomId(null);
              }}
              onLogout={handleLogout}
              onSettingsOpen={() => setSettingsOpen(true)}
              currentTheme={theme}
            />
          </div>

          {/* Center Workspace */}
          <main className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8 min-w-0">
            {currentView === 'dashboard' && (
              <MatchDashboard
                user={user}
                token={token}
                onConnectChat={handleConnectChat}
              />
            )}

            {currentView === 'chat' && (
              <ChatInterface
                user={user}
                token={token}
                initialRoomId={activeChatRoomId}
              />
            )}

            {currentView === 'doubt-solver' && (
              <AIDoubtSolver
                user={user}
                token={token}
                currentTheme={theme}
                initialDoubtQuery={initialDoubtQuery}
                onClearInitialQuery={() => setInitialDoubtQuery('')}
              />
            )}
          </main>

          {/* Right Panel Sidebar */}
          <div className="hidden lg:block h-full flex-shrink-0">
            <RightPanel
              user={user}
              token={token}
              currentTheme={theme}
              onSelectSuggestion={(suggestionText) => {
                setInitialDoubtQuery(suggestionText);
                setCurrentView('doubt-solver');
              }}
            />
          </div>

        </div>
      ) : (
        /* STANDARD CENTRALIZED LAYOUT CONTAINER (MOBILE OR PRE-AUTH/WIZARD VIEWS) */
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-center">
          
          {isFormView ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-6 w-full">
              
              {/* Left Column: 3D Image Showcase */}
              <div className="hidden lg:block lg:col-span-7 perspective-container pr-6">
                <div className="tilted-3d-card relative aspect-[4/3] w-full rounded-3xl overflow-hidden border border-slate-800/80 bg-slate-950/20">
                  <img 
                    src="/login-bg.png" 
                    alt="Students studying together" 
                    className="w-full h-full object-cover opacity-85 select-none pointer-events-none"
                  />
                  {/* Floating Glassmorphic Text Card */}
                  <div className="absolute bottom-8 left-8 right-8 p-6 glass-panel rounded-2xl border border-slate-700/30 shadow-xl tilted-3d-card-inner">
                    <h2 className="text-xl font-bold text-slate-100 dark:text-slate-100 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-indigo-400" />
                      Collaborative Learning Space
                    </h2>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Connect with friends, study together, and collaborate on your academic goals.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Forms */}
              <div className="col-span-1 lg:col-span-5 flex flex-col justify-center">
                
                {/* LOGIN VIEW */}
                {currentView === 'login' && (
                  <div className="w-full max-w-md mx-auto space-y-6 animate-fade-in">
                    <div className="text-center space-y-2">
                      <div className="bg-indigo-600 w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-600/30 mx-auto">
                        <BookOpen className="w-7 h-7 text-white" />
                      </div>
                      <h1 className="text-3xl font-extrabold text-slate-100 dark:text-slate-100 tracking-tight">
                        EduSprout
                      </h1>
                    </div>

                    <div className="glass-panel rounded-2xl p-8 border border-slate-800 shadow-2xl space-y-6">
                      <div className="text-center">
                        <h2 className="text-xl font-bold text-slate-200">Welcome Back</h2>
                        <p className="text-xs text-slate-500 mt-1">Sign in to enter your portal dashboard</p>
                      </div>

                      {loginError && (
                        <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                          {loginError}
                        </div>
                      )}

                      <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Email Address</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                              <Mail className="w-4 h-4" />
                            </span>
                            <input
                              type="email"
                              value={loginEmail}
                              onChange={(e) => setLoginEmail(e.target.value)}
                              placeholder="you@university.edu"
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                              required
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Password</label>
                            <button
                              type="button"
                              onClick={() => {
                                setForgotEmail(loginEmail);
                                setCurrentView('forgot-password');
                              }}
                              className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold"
                            >
                              Forgot password?
                            </button>
                          </div>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                              <Lock className="w-4 h-4" />
                            </span>
                            <input
                              type={showLoginPassword ? "text" : "password"}
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowLoginPassword(!showLoginPassword)}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-350"
                            >
                              {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white py-3.5 px-4 rounded-xl font-bold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all disabled:opacity-50 text-sm"
                        >
                          {loading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <>
                              Sign In
                              <LogIn className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </form>

                      <div className="border-t border-slate-800/80 pt-5 text-center">
                        <p className="text-xs text-slate-400">
                          New to EduSprout?{' '}
                          <button
                            onClick={() => setCurrentView('wizard')}
                            className="text-indigo-400 hover:text-indigo-300 font-bold focus:outline-none inline-flex items-center gap-1"
                          >
                            Create Account
                            <UserPlus className="w-3 h-3" />
                          </button>
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* FORGOT PASSWORD VIEW */}
                {currentView === 'forgot-password' && (
                  <div className="w-full max-w-md mx-auto space-y-6 animate-fade-in">
                    <div className="text-center space-y-2">
                      <div className="bg-indigo-600 w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-600/30 mx-auto">
                        <KeyRound className="w-7 h-7 text-white" />
                      </div>
                      <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
                        Recover Account
                      </h1>
                      <p className="text-sm text-slate-400 max-w-xs mx-auto">
                        Enter your email address below to reset your password security credentials.
                      </p>
                    </div>

                    <div className="glass-panel rounded-2xl p-8 border border-slate-800 shadow-2xl space-y-6">
                      <div className="text-center">
                        <h2 className="text-xl font-bold text-slate-200">Forgot Password</h2>
                        <p className="text-xs text-slate-500 mt-1">We will generate an account recovery link</p>
                      </div>

                      {forgotError && (
                        <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                          {forgotError}
                        </div>
                      )}

                      {forgotSuccess ? (
                        <div className="space-y-4 text-center py-4">
                          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex flex-col items-center gap-2">
                            <CheckCircle className="w-8 h-8" />
                            <span>{forgotSuccess}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed">
                            Check your **backend command server terminal output logs** to copy the mock reset password url link!
                          </p>
                          <button
                            onClick={() => {
                              setForgotSuccess('');
                              setCurrentView('login');
                            }}
                            className="w-full flex items-center justify-center gap-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/40 text-slate-300 py-3 px-4 rounded-xl font-semibold transition-all text-xs"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            Back to Login
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleForgotPassword} className="space-y-4">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Email Address</label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                                <Mail className="w-4 h-4" />
                              </span>
                              <input
                                type="email"
                                value={forgotEmail}
                                onChange={(e) => setForgotEmail(e.target.value)}
                                placeholder="you@university.edu"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                                required
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={forgotLoading}
                            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 px-4 rounded-xl font-bold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all disabled:opacity-50 text-sm"
                          >
                            {forgotLoading ? (
                              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <>
                                Generate Recovery Link
                                <KeyRound className="w-4 h-4" />
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setCurrentView('login')}
                            className="w-full flex items-center justify-center gap-2 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/40 text-slate-300 py-3 px-4 rounded-xl font-semibold transition-all text-xs"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            Back to Login
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                )}

                {/* RESET PASSWORD VIEW */}
                {currentView === 'reset-password' && (
                  <div className="w-full max-w-md mx-auto space-y-6 animate-fade-in">
                    <div className="text-center space-y-2">
                      <div className="bg-indigo-600 w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-600/30 mx-auto">
                        <KeyRound className="w-7 h-7 text-white" />
                      </div>
                      <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
                        Reset Password
                      </h1>
                      <p className="text-sm text-slate-400 max-w-xs mx-auto">
                        Establish a new password for your account access.
                      </p>
                    </div>

                    <div className="glass-panel rounded-2xl p-8 border border-slate-800 shadow-2xl space-y-6">
                      <div className="text-center">
                        <h2 className="text-xl font-bold text-slate-200">Secure Reset</h2>
                        <p className="text-xs text-slate-400 mt-1 break-all">
                          Resetting credentials for: <span className="font-bold text-indigo-400">{recoveryEmail}</span>
                        </p>
                      </div>

                      {resetError && (
                        <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                          {resetError}
                        </div>
                      )}

                      {resetSuccess ? (
                        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex flex-col items-center gap-2 text-center py-6">
                          <CheckCircle className="w-8 h-8 animate-bounce" />
                          <span>{resetSuccess}</span>
                        </div>
                      ) : (
                        <form onSubmit={handleResetPassword} className="space-y-4">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">New Password</label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                                <Lock className="w-4 h-4" />
                              </span>
                              <input
                                type={showNewPassword ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                                required
                              />
                              <button
                                type="button"
                                onClick={() => setShowNewPassword(!showNewPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-350"
                              >
                                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Confirm New Password</label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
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
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-350"
                              >
                                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={resetLoading}
                            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 px-4 rounded-xl font-bold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all disabled:opacity-50 text-sm"
                          >
                            {resetLoading ? (
                              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <>
                                Save New Password
                                <CheckCircle className="w-4 h-4" />
                              </>
                            )}
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                )}

              </div>
            </div>
          ) : (
            <>
              {/* WIZARD REGISTRATION VIEW */}
              {currentView === 'wizard' && (
                <div className="py-8">
                  <ProfileWizard
                    onComplete={handleRegistrationComplete}
                    onBackToLogin={() => setCurrentView('login')}
                  />
                </div>
              )}
            </>
          )}
        </main>
      )}

      {/* SETTINGS MODAL DIALOG OVERLAY */}
      {settingsOpen && (
        <SettingsModal
          user={user}
          token={token}
          theme={theme}
          onThemeChange={(newTheme) => setTheme(newTheme)}
          onClose={() => setSettingsOpen(false)}
          onUpdateUser={(updatedUser) => setUser(updatedUser)}
        />
      )}
    </div>
  );
}
