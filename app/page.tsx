"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Trophy, Clock, CheckCircle2, XCircle, Share2, Activity, Play, Zap, ShieldAlert, Check, Settings, Info, X } from "lucide-react";

const DEFAULT_CONFIG = {
  QUESTIONS_PER_ROUND: 2,
  TIME_PER_QUESTION_MS: 5000,
  SIMULATED_LATENCY_MS: 2500,
};

type AppState =
  | "watching"
  | "countdown"
  | "trivia_sprint"
  | "personal_result"
  | "calculating"
  | "winner_announcement";

interface Question {
  id: number;
  question: string;
  options: string[];
  answer: string;
}

const MOCK_QUESTIONS: Question[] = [
  {
    id: 1,
    question: "Who holds the record for the highest individual score in Test cricket?",
    options: ["Brian Lara", "Sachin Tendulkar", "Don Bradman", "Virender Sehwag"],
    answer: "Brian Lara",
  },
  {
    id: 2,
    question: "Which team won the first ever Cricket World Cup in 1975?",
    options: ["West Indies", "Australia", "England", "India"],
    answer: "West Indies",
  },
  {
    id: 3,
    question: "What is the length of a standard cricket pitch?",
    options: ["22 yards", "20 yards", "24 yards", "18 yards"],
    answer: "22 yards",
  },
  {
    id: 4,
    question: "Who is known as the 'Rawalpindi Express'?",
    options: ["Shoaib Akhtar", "Wasim Akram", "Waqar Younis", "Imran Khan"],
    answer: "Shoaib Akhtar",
  },
  {
    id: 5,
    question: "What is the maximum number of overs a bowler can bowl in a standard ODI?",
    options: ["10", "12", "8", "15"],
    answer: "10",
  }
];

const IPL_TEAMS = [
  "💛 CSK Super Fan", 
  "❤️ RCB Bold Brigade", 
  "💙 MI Paltan", 
  "💜 KKR Knight", 
  "🩷 RR Royals", 
  "🧡 SRH Eagle"
];

export default function KingOfThePitch() {
  const [userTeam] = useState(() => IPL_TEAMS[Math.floor(Math.random() * IPL_TEAMS.length)]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [appState, setAppState] = useState<AppState>("watching");
  const [countdown, setCountdown] = useState(3);
  const [showSettings, setShowSettings] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  
  // Trivia State
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [isBot, setIsBot] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  
  // Visual timer state
  const [timeLeft, setTimeLeft] = useState(config.TIME_PER_QUESTION_MS);
  
  const questionStartTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Update timer max when config changes
  useEffect(() => {
    if (appState === "watching") {
      setTimeLeft(config.TIME_PER_QUESTION_MS);
    }
  }, [config.TIME_PER_QUESTION_MS, appState]);

  // --- State Transitions ---

  const triggerOverEnd = () => {
    setShowSettings(false);
    setShowInfo(false);
    setAppState("countdown");
    setCountdown(3);
  };

  const startSprint = useCallback(() => {
    // Prepare random questions
    const shuffledPool = [...MOCK_QUESTIONS].sort(() => 0.5 - Math.random());
    const selected = shuffledPool.slice(0, config.QUESTIONS_PER_ROUND).map(q => ({
      ...q,
      options: [...q.options].sort(() => 0.5 - Math.random())
    }));
    
    setQuestions(selected);
    setCurrentIndex(0);
    setScore(0);
    setTotalTime(0);
    setIsBot(false);
    setSelectedOption(null);
    setAppState("trivia_sprint");
  }, [config.QUESTIONS_PER_ROUND]);

  const finishSprint = useCallback((finalScore: number, finalTime: number, botFlag: boolean) => {
    setScore(finalScore);
    setTotalTime(finalTime);
    setIsBot(botFlag);
    setAppState("personal_result");
    
    // Move to calculating after showing personal result for 4 seconds
    setTimeout(() => {
      setAppState("calculating");
    }, 4000);
  }, []);

  // --- Effects for Timers & State Management ---

  // Countdown State
  useEffect(() => {
    if (appState === "countdown") {
      if (countdown > 0) {
        const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        startSprint();
      }
    }
  }, [appState, countdown, startSprint]);

  // Question Timer
  useEffect(() => {
    if (appState === "trivia_sprint") {
      // Reset state for new question
      setSelectedOption(null);
      setTimeLeft(config.TIME_PER_QUESTION_MS);
      questionStartTimeRef.current = performance.now();
      
      const interval = 50; // update visual timer every 50ms
      timerIntervalRef.current = setInterval(() => {
        const elapsed = performance.now() - questionStartTimeRef.current;
        const remaining = Math.max(0, config.TIME_PER_QUESTION_MS - elapsed);
        setTimeLeft(remaining);
        
        if (remaining === 0) {
          handleTimeUp();
        }
      }, interval);
      
      return () => {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      };
    }
  }, [appState, currentIndex, config.TIME_PER_QUESTION_MS]);

  // Calculating State
  useEffect(() => {
    if (appState === "calculating") {
      const timer = setTimeout(() => {
        setAppState("winner_announcement");
      }, config.SIMULATED_LATENCY_MS);
      return () => clearTimeout(timer);
    }
  }, [appState, config.SIMULATED_LATENCY_MS]);

  // Winner Announcement State
  useEffect(() => {
    if (appState === "winner_announcement") {
      const timer = setTimeout(() => {
        setAppState("watching");
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [appState]);

  // --- Handlers ---

  const handleTimeUp = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    const newTotalTime = totalTime + config.TIME_PER_QUESTION_MS;
    moveToNextQuestion(score, newTotalTime, isBot);
  };

  const handleAnswer = (option: string) => {
    if (selectedOption !== null) return; // prevent double clicks
    
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setSelectedOption(option);
    
    const timeTaken = performance.now() - questionStartTimeRef.current;
    const isCorrect = option === questions[currentIndex].answer;
    
    let botFlag = isBot;
    if (timeTaken < 150) {
      botFlag = true;
    }
    
    const newScore = isCorrect && !botFlag ? score + 1 : score;
    const newTotalTime = totalTime + timeTaken;
    
    // Short pause to show the selected answer
    setTimeout(() => {
      moveToNextQuestion(newScore, newTotalTime, botFlag);
    }, 800);
  };

  const moveToNextQuestion = (newScore: number, newTotalTime: number, botFlag: boolean) => {
    if (currentIndex + 1 < config.QUESTIONS_PER_ROUND) {
      setScore(newScore);
      setTotalTime(newTotalTime);
      setIsBot(botFlag);
      setCurrentIndex(c => c + 1);
    } else {
      finishSprint(newScore, newTotalTime, botFlag);
    }
  };

  // --- Render Helpers ---

  const renderWatching = () => (
    <>
      <div className="absolute inset-0 flex items-end justify-center pb-24 px-4 z-10 pointer-events-none">
        <button 
          onClick={triggerOverEnd}
          className="bg-green-500 hover:bg-green-400 text-white font-bold py-4 px-8 rounded-full shadow-[0_0_20px_rgba(34,197,94,0.6)] animate-pulse transition-all transform hover:scale-105 flex items-center gap-2 pointer-events-auto"
        >
          <Play size={20} fill="currentColor" />
          Simulate End of Over
        </button>
      </div>

      {/* Global Settings & Info Triggers */}
      <div className="absolute top-16 right-4 z-20 pointer-events-auto flex flex-col gap-3">
        <button 
          onClick={() => { setShowInfo(!showInfo); setShowSettings(false); }}
          className="bg-amber-500/80 hover:bg-amber-500 backdrop-blur-md p-2 rounded-full text-zinc-950 transition-all shadow-[0_0_15px_rgba(251,191,36,0.3)]"
        >
          <Info size={20} />
        </button>
        <button 
          onClick={() => { setShowSettings(!showSettings); setShowInfo(false); }}
          className="bg-black/50 hover:bg-black/80 backdrop-blur-md p-2 rounded-full text-white transition-all shadow-lg"
        >
          <Settings size={20} />
        </button>
      </div>

      {/* Info Modal */}
      {showInfo && (
        <div className="absolute inset-x-4 top-16 bottom-24 z-30 bg-zinc-900/95 backdrop-blur-xl rounded-2xl border border-amber-500/30 shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-8 fade-in duration-300 pointer-events-auto">
          <div className="bg-amber-500 p-4 flex justify-between items-center text-zinc-950 flex-shrink-0">
            <h3 className="font-black flex items-center gap-2 uppercase tracking-wide text-sm">
              <Info size={16} /> Documentation & Strategy
            </h3>
            <button onClick={() => setShowInfo(false)} className="hover:bg-amber-600/50 p-1 rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>
          <div className="p-5 overflow-y-auto custom-scrollbar flex-grow text-sm text-zinc-300 space-y-5">
            <div>
              <h4 className="text-amber-400 font-black uppercase text-xs tracking-wider mb-1">What is it?</h4>
              <p>A high-octane, mobile-first, real-time trivia layer built to run concurrently with live sports streaming. It operates as an embedded interactive overlay during the natural downtime of a cricket match (the commercial breaks between overs).</p>
            </div>
            
            <div>
              <h4 className="text-amber-400 font-black uppercase text-xs tracking-wider mb-1">How it attracts fans</h4>
              <ul className="list-disc pl-4 space-y-1 text-zinc-400">
                <li><strong className="text-zinc-200">Capitalizing on Dead Time:</strong> Replaces 60-90 seconds of repetitive commercials with a hyper-engaging, 10-second burst of interactivity.</li>
                <li><strong className="text-zinc-200">Regional Tribalism:</strong> Automatically assigns players to IPL factions (e.g., CSK Super Fan) to tap into deep-rooted sports identity.</li>
                <li><strong className="text-zinc-200">FOMO & Social Bragging:</strong> The native share integration and visual "Man of the Match" banner drives psychological incentives to beat the current leader.</li>
              </ul>
            </div>

            <div>
              <h4 className="text-amber-400 font-black uppercase text-xs tracking-wider mb-1">How it generates revenue</h4>
              <ul className="list-disc pl-4 space-y-1 text-zinc-400">
                <li><strong className="text-zinc-200">Sponsored Sprints (B2B):</strong> Brands sponsor an entire over-break sprint (e.g., "MRF Power Sprint") with tailored questions, commanding a much higher CPM than passive video ads.</li>
                <li><strong className="text-zinc-200">In-App Purchases (B2C):</strong> Users buy "Lifelines" to pause timers or remove 50% of incorrect options.</li>
                <li><strong className="text-zinc-200">E-Commerce Integration:</strong> Perfect scores dynamically unlock highly-targeted, limited-time discount codes for official team merchandise.</li>
                <li><strong className="text-zinc-200">Zero-Party Data Harvesting:</strong> Seamlessly transition trivia questions into sponsored polls for valuable advertiser data.</li>
              </ul>
            </div>
            
            <div className="bg-zinc-800/50 border border-zinc-700 p-3 rounded-lg flex items-start gap-3 mt-4">
              <Trophy size={20} className="text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs">
                To test the experience, click the pulsating green <strong className="text-green-400">"Simulate End of Over"</strong> button at the bottom of the screen!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute top-28 right-4 z-30 bg-zinc-900/90 backdrop-blur-md p-4 rounded-xl border border-zinc-700/50 shadow-2xl text-white w-64 animate-in fade-in slide-in-from-top-4 duration-200 pointer-events-auto">
          <h3 className="font-bold mb-4 flex items-center gap-2 border-b border-zinc-700 pb-2">
            <Settings size={16} /> Game Settings
          </h3>
          <div className="mb-4">
            <label className="text-xs text-zinc-400 block mb-1">
              Questions per round: <span className="font-bold text-white">{config.QUESTIONS_PER_ROUND}</span>
            </label>
            <input 
              type="range" min="1" max="5" 
              value={config.QUESTIONS_PER_ROUND} 
              onChange={(e) => setConfig({...config, QUESTIONS_PER_ROUND: parseInt(e.target.value)})}
              className="w-full accent-amber-500"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">
              Time per question: <span className="font-bold text-white">{config.TIME_PER_QUESTION_MS / 1000}s</span>
            </label>
            <input 
              type="range" min="3000" max="10000" step="1000"
              value={config.TIME_PER_QUESTION_MS} 
              onChange={(e) => setConfig({...config, TIME_PER_QUESTION_MS: parseInt(e.target.value)})}
              className="w-full accent-amber-500"
            />
          </div>
        </div>
      )}
    </>
  );

  const renderCountdown = () => (
    <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center justify-end bg-gradient-to-t from-black/90 to-transparent pb-12 pt-32 pointer-events-none">
      <div className="text-center animate-bounce">
        <h2 className="text-3xl md:text-4xl font-black text-white italic tracking-wider mb-2 drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]">
          HOWZAT!
        </h2>
        <p className="text-sm md:text-base text-zinc-200 font-semibold mb-4 uppercase tracking-widest">
          Get ready for the Over Sprint
        </p>
        <div className="text-6xl font-black text-amber-400 drop-shadow-[0_0_30px_rgba(251,191,36,1)]">
          {countdown > 0 ? countdown : "GO!"}
        </div>
      </div>
    </div>
  );

  const renderTriviaSprint = () => {
    const q = questions[currentIndex];
    const progress = (timeLeft / config.TIME_PER_QUESTION_MS) * 100;
    
    // Change timer color based on time left
    const timerColor = progress > 50 ? "bg-green-400" : progress > 20 ? "bg-amber-400" : "bg-red-500";

    return (
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end bg-gradient-to-t from-black/90 to-transparent pt-32 pointer-events-none">
        <div className="bg-zinc-900/85 backdrop-blur-md rounded-t-2xl p-4 border-t border-zinc-700/50 shadow-2xl transform transition-all duration-300 pointer-events-auto">
          
          <div className="flex justify-between items-center mb-3">
            <span className="text-zinc-400 font-bold uppercase tracking-wider text-xs">
              Delivery {currentIndex + 1} of {config.QUESTIONS_PER_ROUND}
            </span>
            <div className="flex items-center gap-2 text-zinc-300 font-mono font-bold bg-zinc-800/80 py-1 px-3 rounded-full">
              <Clock size={16} className={progress <= 20 ? "text-red-500 animate-pulse" : "text-amber-400"} />
              {(timeLeft / 1000).toFixed(1)}s
            </div>
          </div>
          
          <div className="w-full bg-zinc-800 rounded-full h-1.5 mb-3 overflow-hidden">
            <div 
              className={`h-1.5 rounded-full transition-all duration-50 ease-linear ${timerColor}`} 
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          <h3 className="text-base font-bold text-white mb-3 leading-tight">
            {q?.question}
          </h3>

          <div className="grid grid-cols-2 gap-2">
            {q?.options.map((opt, i) => {
              let btnStyle = "bg-zinc-800 hover:bg-zinc-700 border-zinc-600 text-white";
              
              if (selectedOption === opt) {
                if (opt === q.answer) {
                  btnStyle = "bg-green-500/20 border-green-500 text-green-400";
                } else {
                  btnStyle = "bg-red-500/20 border-red-500 text-red-400";
                }
              } else if (selectedOption !== null && opt === q.answer) {
                // Show correct answer if they got it wrong
                btnStyle = "bg-green-500/10 border-green-500/50 text-green-300";
              }

              return (
                <button
                  key={i}
                  disabled={selectedOption !== null}
                  onClick={() => handleAnswer(opt)}
                  className={`w-full text-center p-2 rounded-lg border-2 transition-all duration-200 font-semibold text-sm flex justify-center items-center gap-1 ${btnStyle}`}
                >
                  {opt}
                  {selectedOption === opt && opt === q.answer && <CheckCircle2 size={16} />}
                  {selectedOption === opt && opt !== q.answer && <XCircle size={16} />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderPersonalResult = () => (
    <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center justify-end bg-gradient-to-t from-black/95 to-transparent p-6 pb-16 pt-48 text-center pointer-events-none">
      <div className="animate-in fade-in zoom-in duration-500 flex flex-col items-center">
        {isBot ? (
          <>
            <ShieldAlert size={80} className="text-red-500 mb-6 animate-pulse" />
            <h2 className="text-4xl font-black text-white mb-2 uppercase">Bot Detected!</h2>
            <p className="text-xl text-zinc-400 mb-8">Nobody is that fast without a script.</p>
          </>
        ) : (
          <>
            <div className="relative mb-6">
              <Trophy size={80} className={score === config.QUESTIONS_PER_ROUND ? "text-amber-400 drop-shadow-[0_0_20px_rgba(251,191,36,0.6)]" : "text-zinc-400"} />
              {score === config.QUESTIONS_PER_ROUND && (
                <Zap size={32} className="text-yellow-300 absolute -bottom-2 -right-2 animate-bounce" />
              )}
            </div>
            
            <h2 className="text-4xl md:text-5xl font-black text-white mb-2 uppercase italic">
              {score === config.QUESTIONS_PER_ROUND ? "Maximum!" : score > 0 ? "Good Knock!" : "Clean Bowled!"}
            </h2>
            
            <div className="flex gap-4 text-2xl font-bold mb-4">
              <span className={score > 0 ? "text-green-400" : "text-red-400"}>
                {score}/{config.QUESTIONS_PER_ROUND} Boundaries
              </span>
              <span className="text-zinc-600">|</span>
              <span className="text-blue-400">
                {(totalTime / 1000).toFixed(2)}s
              </span>
            </div>
            <div className="text-amber-500 font-bold mb-8 text-sm uppercase tracking-wider bg-zinc-900/80 px-4 py-2 rounded-full border border-amber-500/30">
              {userTeam}
            </div>
          </>
        )}
        
        <div className="flex flex-col items-center opacity-80 animate-pulse mt-8">
          <Activity className="text-zinc-400 mb-2" />
          <p className="text-zinc-300 font-medium">Waiting for the rest of the stadium to finish their innings...</p>
        </div>
      </div>
    </div>
  );

  const renderCalculating = () => (
    <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center justify-end bg-gradient-to-t from-black/95 to-transparent pb-10 pt-32 pointer-events-none">
      <div className="relative w-16 h-16 mb-4">
        <div className="absolute inset-0 border-4 border-zinc-800 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-amber-400 rounded-full border-t-transparent animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <Check size={20} className="text-amber-400/50 animate-pulse" />
        </div>
      </div>
      <h3 className="text-lg font-black text-white uppercase tracking-widest animate-pulse drop-shadow-md">
        Going Upstairs...
      </h3>
      <p className="text-xs text-zinc-400 mt-2 font-mono">Checking the snickometer for the final verdict...</p>
    </div>
  );

  const renderWinnerAnnouncement = () => {
    // Determine winner based on user performance or mock data if user failed
    const userIsWinner = !isBot && score === config.QUESTIONS_PER_ROUND;
    const finalScoreCalc = (config.QUESTIONS_PER_ROUND * 10000) - totalTime;
    
    const winnerData = userIsWinner ? {
      name: "You",
      state: "Local",
      score: Math.max(0, Math.floor(finalScoreCalc)),
      affiliation: userTeam
    } : {
      name: "Rahul",
      state: "Karnataka",
      score: 18450,
      affiliation: "🔥 Die-hard RCB Fan"
    };

    return (
      <div className="absolute inset-x-0 bottom-0 z-30 flex flex-col bg-gradient-to-t from-black/90 to-transparent pt-24 items-center overflow-hidden pointer-events-none">
        {/* Banner dropping animation */}
        <div className="w-full animate-in slide-in-from-bottom-full fade-in duration-700 ease-out fill-mode-forwards relative z-10 pointer-events-auto">
          <div className="bg-gradient-to-br from-amber-500 via-yellow-400 to-amber-600 p-0.5 rounded-t-xl shadow-[0_0_50px_rgba(251,191,36,0.4)] relative overflow-hidden">
            
            {/* Shimmer effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
            
            <div className="bg-zinc-950 rounded-t-[10px] p-3 relative overflow-hidden flex flex-col gap-2">
              <div className="absolute -top-10 -right-10 text-amber-500/10">
                <Trophy size={100} />
              </div>

              {/* Header: Title and Score */}
              <div className="flex justify-between items-center z-10 border-b border-zinc-800/50 pb-2">
                <div className="flex items-center gap-1.5">
                  <Trophy size={14} className="text-amber-400" />
                  <span className="text-amber-400 font-black tracking-widest uppercase text-[10px]">Man of the Match</span>
                </div>
                <div className="flex items-center gap-1.5 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  <span className="text-amber-400 font-mono font-black text-xs">{winnerData.score.toLocaleString()}</span>
                  <span className="text-amber-500/70 text-[8px] uppercase tracking-wider">PTS</span>
                </div>
              </div>
              
              {/* Profile Row: Avatar + Name + Affiliation */}
              <div className="flex items-center gap-3 z-10">
                <div className="w-10 h-10 rounded-full border border-amber-400 overflow-hidden shadow-[0_0_10px_rgba(251,191,36,0.4)] flex-shrink-0">
                  <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${winnerData.name}`} alt="Winner Avatar" className="w-full h-full object-cover bg-zinc-800" />
                </div>
                <div className="flex flex-col justify-center text-left">
                  <h2 className="text-sm font-black text-white leading-tight">
                    {winnerData.name} <span className="text-zinc-500 text-[10px] font-medium ml-1">from {winnerData.state}</span>
                  </h2>
                  <p className="text-amber-500 text-[10px] font-bold">
                    {winnerData.affiliation}
                  </p>
                </div>
              </div>

              <button 
                onClick={() => alert("Native Share API triggered!")}
                className="mt-1 relative z-10 flex items-center justify-center gap-1.5 w-full bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 text-xs font-black py-2 rounded-lg transition-all shadow-[0_0_15px_rgba(251,191,36,0.3)] uppercase tracking-wide"
              >
                <Share2 size={14} />
                Brag to Friends
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center font-sans">
      {/* Mobile constraint container for desktop viewing */}
      <div className="relative w-full h-[100dvh] max-w-md mx-auto bg-zinc-950 overflow-hidden shadow-2xl md:h-[850px] md:max-h-[90vh] md:rounded-[2.5rem] md:border-8 md:border-zinc-800">
        
        {/* Background Video */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-black/30 z-10"></div> {/* Overlay to darken video slightly */}
          <iframe
            className="w-[300%] h-[100%] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-80"
            src="https://www.youtube.com/embed/V4SuD5NVsdk?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=V4SuD5NVsdk"
            title="Live Cricket Stream"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          ></iframe>
        </div>

        {/* Global UI Header (visible in all states except winner) */}
        <div className="absolute top-0 left-0 right-0 z-10 p-4 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
          <div className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded flex items-center gap-1 animate-pulse">
            <div className="w-2 h-2 bg-white rounded-full"></div>
            LIVE
          </div>
          <div className="text-white font-black italic tracking-widest opacity-80 flex items-center gap-2">
            <Trophy size={16} className="text-amber-400" />
            KING OF THE PITCH
          </div>
        </div>

        {/* State Machine Rendering */}
        {appState === "watching" && renderWatching()}
        {appState === "countdown" && renderCountdown()}
        {appState === "trivia_sprint" && renderTriviaSprint()}
        {appState === "personal_result" && renderPersonalResult()}
        {appState === "calculating" && renderCalculating()}
        {appState === "winner_announcement" && renderWinnerAnnouncement()}
      </div>
      
      {/* Global styles for animations not built into Tailwind defaults */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `}} />
    </div>
  );
}
