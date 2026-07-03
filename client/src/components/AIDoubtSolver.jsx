import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, Upload, FileText, Send, HelpCircle, AlertCircle, 
  ChevronDown, ChevronUp, BookOpen, Trash2, CheckCircle2,
  Mic, MicOff, Volume2, VolumeX
} from 'lucide-react';

export default function AIDoubtSolver({ user, token, currentTheme, initialDoubtQuery, onClearInitialQuery }) {
  const [questionText, setQuestionText] = useState('');
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  
  // Accordion active question index
  const [activeQuestion, setActiveQuestion] = useState(null);
  
  // Drag & drop state
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // Voice states
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef(null);

  // Auto-speak result when solved
  useEffect(() => {
    if (result) {
      speakResult(result);
    }
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, [result]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setError('');
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setQuestionText((prev) => (prev ? prev + ' ' + transcript : transcript));
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        if (event.error !== 'no-speech') {
          setError("Voice input error: " + event.error);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (e) {
      console.error(e);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  const speakResult = (resVal) => {
    const activeResult = resVal || result;
    if (!activeResult) return;

    if (isSpeaking) {
      window.speechSynthesis?.cancel();
      setIsSpeaking(false);
      return;
    }

    if (!window.speechSynthesis) {
      alert("Text-to-speech is not supported in this browser.");
      return;
    }

    let speechText = `Doubt resolved. Topic: ${activeResult.title}. `;
    if (activeResult.explanation && activeResult.explanation.length > 0) {
      speechText += "Explanation steps: ";
      activeResult.explanation.forEach((step, idx) => {
        speechText += `Step ${idx + 1}: ${step}. `;
      });
    }
    if (activeResult.importantQuestions && activeResult.importantQuestions.length > 0) {
      speechText += `Here is an important practice question: ${activeResult.importantQuestions[0].question}. The answer is: ${activeResult.importantQuestions[0].answer}`;
    }

    // Filter non-Latin scripts (Telugu, etc.)
    const cleanSpeech = speechText
      .replace(/[\u0C00-\u0C7F]/g, '')
      .replace(/[\u0900-\u097F]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    utterance.lang = 'en-US';

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  // Auto-solve query from panel suggestion
  const triggerAutoSolve = async (queryText) => {
    setQuestionText(queryText);
    setIsLoading(true);
    setError('');
    setResult(null);
    setActiveQuestion(null);

    await new Promise((resolve) => setTimeout(resolve, 1500));

    try {
      const payload = {
        questionText: queryText.trim(),
        fileName: null,
        fileType: null
      };

      const res = await fetch('/api/doubt-solver/solve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to solve doubt');
      
      setResult(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error processing query. Make sure backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialDoubtQuery) {
      triggerAutoSolve(initialDoubtQuery);
      if (onClearInitialQuery) onClearInitialQuery();
    }
  }, [initialDoubtQuery]);

  // Example Presets based on enrolled course
  const enrolledSubject = user?.courses && user.courses[0] ? user.courses[0].course_code : '';
  let presets = [
    { label: 'Math: Solve Equation', text: 'Solve step-by-step: 3x + 9 = 27' },
    { label: 'Physics: Newton\'s Laws', text: 'Explain Newton\'s Three Laws of Motion with examples.' },
    { label: 'History: World War I', text: 'What were the main causes of World War I?' }
  ];

  if (enrolledSubject === 'MATHS') {
    presets = [
      { label: 'Math: Solve Equation', text: 'Solve step-by-step: 3x + 9 = 27' },
      { label: 'Math: Perimeter of Square', text: 'Find the perimeter of a square with side length 5 cm' },
      { label: 'Math: Pythagoras Theorem', text: 'In a right triangle, base is 6 cm and height is 8 cm. Find hypotenuse.' }
    ];
  } else if (enrolledSubject === 'BIOLOGY') {
    presets = [
      { label: 'Biology: Photosynthesis', text: 'Explain the process and chemical equation of photosynthesis.' },
      { label: 'Biology: Cell Structure', text: 'What are the main differences between plant and animal cells?' },
      { label: 'Biology: DNA Structure', text: 'Describe the double helix structure of DNA.' }
    ];
  } else if (enrolledSubject === 'PHYSICS') {
    presets = [
      { label: 'Physics: Newton\'s Laws', text: 'Explain Newton\'s Three Laws of Motion with examples.' },
      { label: 'Physics: Ohm\'s Law', text: 'State Ohm\'s Law and its mathematical formula.' },
      { label: 'Physics: Gravity vs Mass', text: 'Explain the difference between mass and weight.' }
    ];
  } else if (enrolledSubject === 'CHEMISTRY') {
    presets = [
      { label: 'Chemistry: Periodic Table', text: 'Explain how elements are arranged in the periodic table.' },
      { label: 'Chemistry: Balancing Equations', text: 'Balance this chemical equation: H2 + O2 = H2O' },
      { label: 'Chemistry: Acids & Bases', text: 'What are the properties of acids and bases?' }
    ];
  } else if (enrolledSubject === 'ZOOLOGY') {
    presets = [
      { label: 'Zoology: Animal Classification', text: 'Explain the main differences between vertebrates and invertebrates.' },
      { label: 'Zoology: Mammals', text: 'What are the distinct characteristics of mammals?' },
      { label: 'Zoology: Adaptation', text: 'How do animals adapt to desert environments?' }
    ];
  } else if (enrolledSubject === 'GEOGRAPHY') {
    presets = [
      { label: 'Geography: Plate Tectonics', text: 'Describe how tectonic plates form mountains and cause earthquakes.' },
      { label: 'Geography: Water Cycle', text: 'Explain the stages of the water cycle.' },
      { label: 'Geography: Climate Zones', text: 'What are the major climate zones on Earth?' }
    ];
  } else if (enrolledSubject === 'HISTORY') {
    presets = [
      { label: 'History: World War I', text: 'What were the main causes of World War I?' },
      { label: 'History: Industrial Revolution', text: 'How did the Industrial Revolution change society?' },
      { label: 'History: French Revolution', text: 'Explain the significance of the French Revolution.' }
    ];
  }

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    setError('');
    
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles && droppedFiles.length > 0) {
      const selectedFile = droppedFiles[0];
      const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
      
      if (validTypes.includes(selectedFile.type) || selectedFile.name.endsWith('.pdf')) {
        setFile(selectedFile);
      } else {
        setError('Please upload a valid PDF document or Image file (PNG/JPG).');
      }
    }
  };

  const handleFileSelect = (e) => {
    setError('');
    const selectedFiles = e.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      const selectedFile = selectedFiles[0];
      setFile(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const selectPreset = (text) => {
    setQuestionText(text);
  };

  const handleSolve = async (e) => {
    if (e) e.preventDefault();
    if (!questionText.trim() && !file) {
      setError('Please type a question or upload a file to solve.');
      return;
    }

    setIsLoading(true);
    setError('');
    setResult(null);
    setActiveQuestion(null);

    // Simulate database network lag or AI computation for polished skeleton loaders
    await new Promise((resolve) => setTimeout(resolve, 1500));

    try {
      const payload = {
        questionText: questionText.trim(),
        fileName: file ? file.name : null,
        fileType: file ? file.type : null
      };

      const res = await fetch('/api/doubt-solver/solve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to solve doubt');
      
      setResult(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error processing query. Make sure backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearAll = () => {
    setQuestionText('');
    removeFile();
    setResult(null);
    setError('');
    setActiveQuestion(null);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="w-full h-44 rounded-2xl overflow-hidden relative border border-slate-800/80 shadow-xl">
        <img 
          src="/dashboard-bg.png" 
          alt="AI Doubt Solver Banner" 
          className="w-full h-full object-cover opacity-75 select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent flex flex-col justify-end p-6">
          <h2 className="text-2xl font-extrabold text-white drop-shadow-md flex items-center gap-2">
            AI Doubt Solver
            <Sparkles className="w-6 h-6 text-indigo-400 fill-indigo-400/20" />
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-lg drop-shadow">
            Type your academic questions or upload homework worksheets (PDF/Images) to receive simplified, step-by-step explanations.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Input Form Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 shadow-xl space-y-6">
            <div>
              <h3 className="font-bold text-base text-slate-200">Ask Your Doubt</h3>
              <p className="text-xs text-slate-500 mt-0.5">Type or upload your school doubts below</p>
            </div>

            {error && (
              <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSolve} className="space-y-5">
              {/* Question Text Area */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Type Question</label>
                  <button
                    type="button"
                    onClick={handleVoiceInput}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all text-[10px] font-bold ${
                      isListening
                        ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-750 text-slate-400 hover:text-slate-350'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-3 h-3 text-red-400" />
                        <span>Stop Listening</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3 h-3 text-indigo-400" />
                        <span>Voice Dictate</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="e.g., Explain cell structure in biology or solve quadratic equation x² - 5x + 6 = 0"
                  className="w-full h-32 bg-slate-900 border border-slate-800 rounded-xl py-3 px-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all resize-none"
                />
              </div>

              {/* Drag and Drop File Area */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Upload Homework Document</label>
                
                {!file ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
                      isDragOver
                        ? 'border-indigo-500 bg-indigo-500/5'
                        : 'border-slate-800 bg-slate-950/20 hover:border-slate-700 hover:bg-slate-900/10'
                    }`}
                  >
                    <Upload className={`w-8 h-8 ${isDragOver ? 'text-indigo-400 animate-bounce' : 'text-slate-500'}`} />
                    <div>
                      <p className="text-xs font-semibold text-slate-300">Drag & drop your files here</p>
                      <p className="text-[10px] text-slate-500 mt-1">Supports PDF or PNG/JPG Images</p>
                    </div>
                    <button
                      type="button"
                      className="mt-2 text-[10px] text-indigo-400 hover:text-indigo-300 font-bold border border-slate-800 bg-slate-900 hover:bg-slate-800 py-1 px-3 rounded-lg transition-all"
                    >
                      Browse Files
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileSelect}
                      accept="application/pdf,image/png,image/jpeg,image/jpg"
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-slate-900/40">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="bg-indigo-600/10 p-2.5 rounded-lg border border-indigo-500/20 text-indigo-400 flex-shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-bold text-slate-200 truncate">{file.name}</p>
                        <p className="text-[9px] text-slate-500 mt-0.5">
                          {(file.size / 1024).toFixed(1)} KB • Ready to solve
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={removeFile}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                      title="Remove document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-50 text-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  Solve Doubt
                </button>
                {(questionText || file || result) && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-slate-350 py-3.5 px-4 rounded-xl text-xs font-bold transition-all"
                  >
                    Clear
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Preset Doubts Panel */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 shadow-xl space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Quick Test Templates</h4>
            <div className="flex flex-col gap-2">
              {presets.map((preset, index) => (
                <button
                  key={index}
                  onClick={() => selectPreset(preset.text)}
                  className="w-full text-left p-3.5 rounded-xl bg-slate-900/50 border border-slate-900 hover:border-slate-800 hover:bg-slate-900/90 text-xs text-slate-300 hover:text-indigo-400 transition-all flex items-center justify-between"
                >
                  <span>{preset.label}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 rotate-270" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Output Answer Panel */}
        <div className="lg:col-span-6">
          {/* Default Unsolved Landing Card */}
          {!isLoading && !result && (
            <div className="glass-panel rounded-2xl p-8 border border-slate-800 shadow-xl text-center py-24 space-y-4">
              <div className="h-16 w-16 bg-slate-900 rounded-2xl border border-slate-850 flex items-center justify-center mx-auto text-indigo-400 shadow-lg">
                <HelpCircle className="w-8 h-8" />
              </div>
              <div className="max-w-sm mx-auto space-y-2">
                <h3 className="text-base font-bold text-slate-200">Awaiting Your Doubt</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Type a query or upload a file worksheet on the left, then click **Solve Doubt** to get a simple, structured explanation here.
                </p>
              </div>
            </div>
          )}

          {/* Skeleton Loader while resolving */}
          {isLoading && (
            <div className="glass-panel rounded-2xl p-6 border border-slate-800 shadow-xl space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-16 h-6 bg-slate-800 rounded-lg animate-pulse" />
                <div className="w-32 h-6 bg-slate-850 rounded-lg animate-pulse" />
              </div>
              <div className="w-2/3 h-8 bg-slate-800 rounded-lg animate-pulse" />
              
              <div className="space-y-3 pt-4 border-t border-slate-850">
                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-full bg-slate-800 flex-shrink-0 animate-pulse" />
                  <div className="space-y-2 flex-1">
                    <div className="w-full h-4 bg-slate-800 rounded-md animate-pulse" />
                    <div className="w-5/6 h-3 bg-slate-850 rounded-md animate-pulse" />
                  </div>
                </div>
                <div className="flex gap-3 items-start pt-3">
                  <div className="w-6 h-6 rounded-full bg-slate-800 flex-shrink-0 animate-pulse" />
                  <div className="space-y-2 flex-1">
                    <div className="w-11/12 h-4 bg-slate-800 rounded-md animate-pulse" />
                    <div className="w-4/5 h-3 bg-slate-850 rounded-md animate-pulse" />
                  </div>
                </div>
                <div className="flex gap-3 items-start pt-3">
                  <div className="w-6 h-6 rounded-full bg-slate-800 flex-shrink-0 animate-pulse" />
                  <div className="space-y-2 flex-1">
                    <div className="w-5/6 h-4 bg-slate-800 rounded-md animate-pulse" />
                    <div className="w-3/4 h-3 bg-slate-850 rounded-md animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Answer and Questions Presentation Card */}
          {!isLoading && result && (
            <div className="space-y-6 animate-fade-in">
              {/* Explanation card */}
              <div className="glass-panel rounded-2xl p-6 border border-slate-850 shadow-xl space-y-6">
                {/* Subject badge and Title */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 bg-indigo-600/10 text-indigo-400 border border-indigo-500/25 rounded-lg text-[10px] font-extrabold uppercase tracking-wide">
                      {result.subject}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      Resolved Doubt
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => speakResult()}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all text-xs font-bold ${
                      isSpeaking
                        ? 'bg-rose-600/10 border-rose-500/30 text-rose-400 hover:bg-rose-600/20'
                        : 'bg-indigo-600/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-600/20'
                    }`}
                    title={isSpeaking ? "Mute explanation" : "Listen to explanation"}
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 animate-pulse text-rose-400" />
                        <span className="text-rose-400">Stop Reading</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="text-indigo-400">Listen Voice</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <h3 className="font-extrabold text-lg text-slate-200 leading-snug">
                    {result.title}
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Processed {file ? `document file "${file.name}"` : 'text query'} in simple terms
                  </p>
                </div>

                {/* Steps of explanation */}
                <div className="space-y-4 pt-4 border-t border-slate-900">
                  {result.explanation.map((step, idx) => (
                    <div key={idx} className="flex gap-3.5 items-start">
                      <div className="h-6 w-6 rounded-lg bg-indigo-600/15 border border-indigo-500/20 text-indigo-400 font-extrabold text-[10px] flex items-center justify-center flex-shrink-0">
                        {idx + 1}
                      </div>
                      <p className="text-xs text-slate-350 leading-relaxed pt-0.5">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Important Questions card */}
              <div className="glass-panel rounded-2xl p-6 border border-slate-850 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-200">Important Study Questions</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">Dynamic test questions compiled based on this topic</p>
                  </div>
                  <HelpCircle className="w-5 h-5 text-indigo-400 fill-indigo-400/10" />
                </div>

                <div className="space-y-2.5 pt-2">
                  {result.importantQuestions.map((q, idx) => {
                    const isOpen = activeQuestion === idx;
                    return (
                      <div 
                        key={idx} 
                        className={`rounded-xl border transition-all ${
                          isOpen 
                            ? 'bg-indigo-600/5 border-indigo-500/20' 
                            : 'bg-slate-900/30 border-slate-900 hover:border-slate-850 hover:bg-slate-900/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveQuestion(isOpen ? null : idx)}
                          className="w-full text-left p-4 flex items-center justify-between gap-3 font-semibold text-xs text-slate-300 hover:text-slate-200"
                        >
                          <div className="flex gap-2 min-w-0">
                            <span className="text-indigo-400 font-bold flex-shrink-0">Q{idx + 1}.</span>
                            <span className="truncate">{q.question}</span>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
                          )}
                        </button>
                        
                        {isOpen && (
                          <div className="px-4 pb-4 pt-1 border-t border-slate-850/60 text-xs text-slate-400 leading-relaxed font-normal">
                            <div className="flex gap-2 text-indigo-300 font-semibold mb-1">
                              <span>Answer:</span>
                            </div>
                            <p>{q.answer}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
