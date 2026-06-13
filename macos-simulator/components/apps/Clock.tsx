"use client";
import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ClockIcon from "../icons/ClockIcon";


type City = {
  name: string;
  timezone: string;
};

type Alarm = {
  id: string;
  time: string; // "HH:MM"
  label: string;
  enabled: boolean;
};

function DayPhaseIcon({ isDay }: { isDay: boolean }) {
  if (isDay) {
    return (
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />
    </svg>
  );
}

export default function Clock() {
  const [activeTab, setActiveTab] = useState<'world' | 'alarm' | 'stopwatch' | 'timer'>('world');

  const tabs = [
    { id: 'world', label: 'World Clock' },
    { id: 'alarm', label: 'Alarm' },
    { id: 'stopwatch', label: 'Stopwatch' },
    { id: 'timer', label: 'Timer' },
  ];

  // ── World Clock State ──────────────────────────────────────────────────
  const [cities, setCities] = useState<City[]>([
    { name: 'Cupertino', timezone: 'America/Los_Angeles' },
    { name: 'New York', timezone: 'America/New_York' },
    { name: 'London', timezone: 'Europe/London' },
    { name: 'Mumbai', timezone: 'Asia/Kolkata' },
  ]);

  const [now, setNow] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCityName, setNewCityName] = useState('');
  const [newCityTimezone, setNewCityTimezone] = useState('America/Los_Angeles');

  // ── Alarm State ────────────────────────────────────────────────────────
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [showAddAlarm, setShowAddAlarm] = useState(false);
  const [newAlarmTime, setNewAlarmTime] = useState('07:00');
  const [newAlarmLabel, setNewAlarmLabel] = useState('Alarm');
  const [activeAlarm, setActiveAlarm] = useState<Alarm | null>(null);

  // ── Stopwatch State ────────────────────────────────────────────────────
  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const rafRef = useRef<number | null>(null);

  const handleStartStopwatch = () => {
    if (isRunning) return;
    setIsRunning(true);
    setStartTime(performance.now() - elapsed);
  };

  const handleStopStopwatch = () => {
    setIsRunning(false);
  };

  const handleResetStopwatch = () => {
    setIsRunning(false);
    setElapsed(0);
    setStartTime(null);
    setLaps([]);
  };

  const handleLap = () => {
    setLaps(prev => [elapsed, ...prev]);
  };

  useEffect(() => {
    if (!isRunning) return;

    const update = (time: number) => {
      setElapsed(time - (startTime ?? time));
      rafRef.current = requestAnimationFrame(update);
    };

    rafRef.current = requestAnimationFrame(update);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isRunning]);

  const formatStopwatchTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
  };

  const MAX_MINUTES = 9999;
  const MAX_HOURS_DISPLAY = 999;

  // ── Timer State ────────────────────────────────────────────────────────
  const [duration, setDuration] = useState(0); // in ms
  const [remaining, setRemaining] = useState(0);
  const [timerInputValue, setTimerInputValue] = useState('');
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerStartTime, setTimerStartTime] = useState<number | null>(null);
  const [tick, setTick] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const timerRafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isTimerRunning) return;

    const interval = setInterval(() => {
      setTick(true);
      setTimeout(() => setTick(false), 120); // quick pulse
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const handleStartTimer = () => {
    if (duration <= 0) return;
    setIsTimerRunning(true);
    setTimerStartTime(performance.now() - (duration - remaining));
  };

  const handleStopTimer = () => {
    setIsTimerRunning(false);
    if (timerRafRef.current) cancelAnimationFrame(timerRafRef.current);
  };

  const handleResetTimer = () => {
    setIsTimerRunning(false);
    setRemaining(duration);
    const minutes = Math.floor(duration / 60000);
    setTimerInputValue(minutes > 0 ? minutes.toString() : '');
    if (timerRafRef.current) cancelAnimationFrame(timerRafRef.current);
  };

  const handleTimerInputChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '');
    const parsed = digitsOnly ? parseInt(digitsOnly, 10) : 0;
    const clampedMinutes = Math.min(parsed, MAX_MINUTES);
    const nextValue = digitsOnly === '' ? '' : clampedMinutes.toString();
    const nextDuration = clampedMinutes * 60000;

    setTimerInputValue(nextValue);
    setDuration(nextDuration);
    setRemaining(nextDuration);
  };

  const triggerCompletion = () => {
    setIsFinishing(true);
    setTimeout(() => {
      setIsFinishing(false);
      alert("Time's up!");
    }, 600);
  };

  useEffect(() => {
    if (!isTimerRunning) return;

    const update = (time: number) => {
      if (timerStartTime === null) return;
      const elapsed = time - timerStartTime;
      const newRemaining = Math.max(duration - elapsed, 0);

      setRemaining(newRemaining);

      if (newRemaining > 0) {
        timerRafRef.current = requestAnimationFrame(update);
      } else {
        setIsTimerRunning(false);
        triggerCompletion();
      }
    };

    timerRafRef.current = requestAnimationFrame(update);
    return () => {
      if (timerRafRef.current) cancelAnimationFrame(timerRafRef.current);
    };
  }, [isTimerRunning]);

  const formatTimerTime = (ms: number) => {
    let hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    
    hours = Math.min(hours, MAX_HOURS_DISPLAY);

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Alarm Engine
  useEffect(() => {
    const currentHMS = now.toTimeString().slice(0, 8); // "HH:MM:SS"
    const currentHM = currentHMS.slice(0, 5); // "HH:MM"
    
    // Only trigger exactly at the 00 second mark to avoid spam
    if (currentHMS.endsWith(':00')) {
      const triggered = alarms.find(a => a.enabled && a.time === currentHM);
      if (triggered && !activeAlarm) {
        setActiveAlarm(triggered);
        // Disable non-repeating alarm
        setAlarms(prev => prev.map(a => a.id === triggered.id ? { ...a, enabled: false } : a));
      }
    }
  }, [now, alarms, activeAlarm]);

  const getTime = (timezone: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZone: timezone,
      }).format(now);
    } catch {
      return "Invalid TZ";
    }
  };

  const getDayNight = (timezone: string) => {
    try {
      const hourStr = new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hour12: false,
        timeZone: timezone,
      }).format(now);
      const hour = parseInt(hourStr, 10);
      const isDay = hour >= 6 && hour < 18;

      const diffStr = new Intl.DateTimeFormat('en-US', {
        timeZoneName: 'shortOffset',
        timeZone: timezone,
      }).format(now).split(' ')[1] || '';

      return {
        isDay,
        label: `${isDay ? 'Today' : 'Tonight'}, ${diffStr}`,
      };
    } catch {
      return null;
    }
  };

  const handleAddCity = () => {
    if (!newCityName.trim()) return;
    setCities([...cities, { name: newCityName, timezone: newCityTimezone }]);
    setNewCityName('');
    setShowAddModal(false);
  };

  const handleRemoveCity = (index: number) => {
    setCities(cities.filter((_, i) => i !== index));
  };

  const handleAddAlarm = () => {
    if (!newAlarmTime) return;
    setAlarms([...alarms, {
      id: Date.now().toString(),
      time: newAlarmTime,
      label: newAlarmLabel || "Alarm",
      enabled: true
    }]);
    setShowAddAlarm(false);
    setNewAlarmTime('07:00');
    setNewAlarmLabel('Alarm');
  };

  const toggleAlarm = (id: string) => {
    setAlarms(alarms.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a));
  };

  const deleteAlarm = (id: string) => {
    setAlarms(alarms.filter(a => a.id !== id));
  };

  const TIMEZONE_OPTIONS = [
    { label: "Pacific Time (US)", value: "America/Los_Angeles" },
    { label: "Eastern Time (US)", value: "America/New_York" },
    { label: "London", value: "Europe/London" },
    { label: "Paris", value: "Europe/Paris" },
    { label: "Tokyo", value: "Asia/Tokyo" },
    { label: "Sydney", value: "Australia/Sydney" },
    { label: "Mumbai", value: "Asia/Kolkata" },
    { label: "Dubai", value: "Asia/Dubai" },
  ];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Basic navigation or interactions if needed
    // For now we just prevent default for focused state
    if (activeTab === 'stopwatch') {
      if (e.code === 'Space') {
        e.preventDefault();
        isRunning ? handleStopStopwatch() : handleStartStopwatch();
      }
    }
  };

  return (
    <div 
      className="w-full h-full bg-gray-100 dark:bg-[#1c1c1e] rounded-b-xl flex flex-col font-sans select-none overflow-hidden relative transition-colors duration-300 text-black dark:text-white outline-none cursor-default"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      
      {/* TOP TAB BAR */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-black/5 dark:border-white/10 px-3 sm:px-4 shrink-0 bg-white dark:bg-[#28282b] z-10 transition-colors cursor-default">
        <div />

        <div className="flex items-center justify-center gap-1 sm:gap-4 whitespace-nowrap">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab(tab.id as typeof activeTab);
                }}
                className={`
                  relative px-2 sm:px-4 py-2 text-sm font-medium transition-colors duration-200
                  ${isActive 
                    ? "text-[var(--accent)]" 
                    : "text-gray-400 hover:text-black dark:hover:text-white"
                  }
                `}
              >
                {tab.label}
                {isActive && (
                  <motion.div
                    layoutId="clock-tab-indicator"
                    className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--accent)]"
                    transition={{ type: "spring", stiffness: 500, damping: 42, mass: 0.8 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex justify-end">
          {(activeTab === 'world' || activeTab === 'alarm') ? (
            <button
              onClick={() => activeTab === 'world' ? setShowAddModal(true) : setShowAddAlarm(true)}
              className="h-8 w-8 flex items-center justify-center text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors text-2xl leading-none rounded-md hover:bg-black/5 dark:hover:bg-white/5"
              aria-label={activeTab === 'world' ? 'Add city' : 'Add alarm'}
            >
              +
            </button>
          ) : (
            <div className="h-8 w-8" />
          )}
        </div>
      </div>

      {/* CONTENT AREA */}
      <div className={`flex-1 p-4 relative bg-transparent ${
        activeTab === 'timer' ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'
      }`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full flex flex-col items-center"
          >
            {activeTab === 'world' && (
              <div className="w-full flex justify-center">
                <div className="w-full max-w-2xl flex flex-col gap-2">
                  
                  {cities.map((city, index) => {
                    const dayNight = getDayNight(city.timezone);
                    return (
                      <div key={index} className="group relative flex justify-between items-center p-4 rounded-xl bg-white dark:bg-white/5 hover:bg-black/5 dark:hover:bg-white/10 transition-colors border border-black/10 dark:border-white/5 shadow-sm dark:shadow-none">
                        <div className="flex flex-col">
                          <div className="text-gray-500 dark:text-gray-400 text-sm mb-1 flex items-center gap-1.5">
                            {dayNight && <DayPhaseIcon isDay={dayNight.isDay} />}
                            <span>{dayNight ? dayNight.label : 'Time unavailable'}</span>
                          </div>
                          <div className="text-black dark:text-white text-2xl font-medium tracking-tight leading-none">{city.name}</div>
                        </div>
                        <div className="text-black dark:text-white text-4xl font-light tracking-tight tabular-nums">
                          {getTime(city.timezone)}
                        </div>
                        
                        {/* Delete Button */}
                        <button 
                          onClick={() => handleRemoveCity(index)}
                          className="absolute -right-2 -top-2 w-6 h-6 rounded-full bg-[#ff453a] border border-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity transform scale-90 hover:scale-100 shadow-md z-10"
                        >
                          <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                            <path d="M6 6l12 12M18 6l-12 12" />
                          </svg>
                        </button>
                      </div>
                    );
                  })}
                  
                  {cities.length === 0 && (
                    <div className="text-gray-500 text-center mt-10">No cities added.</div>
                  )}
                  
                </div>
              </div>
            )}

            {/* ALARM TAB */}
            {activeTab === 'alarm' && (
              <div className="w-full flex justify-center">
                <div className="w-full max-w-2xl flex flex-col gap-2">
                  
                  {alarms.map((alarm) => (
                    <div key={alarm.id} className="group relative flex justify-between items-center p-4 rounded-xl bg-white dark:bg-white/5 hover:bg-black/5 dark:hover:bg-white/10 transition-colors border border-black/10 dark:border-white/5 shadow-sm dark:shadow-none">
                      <div className="flex flex-col">
                        <div className="text-black dark:text-white text-4xl font-light tracking-tight tabular-nums mb-1">
                          {alarm.time}
                        </div>
                        <div className="text-gray-500 dark:text-gray-400 text-sm font-medium">{alarm.label}</div>
                      </div>
                      
                      <div className="flex items-center">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="sr-only peer" 
                            checked={alarm.enabled}
                            onChange={() => toggleAlarm(alarm.id)}
                          />
                          <div className="w-11 h-6 bg-gray-400 dark:bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--accent)]"></div>
                        </label>
                      </div>

                      {/* Delete Button */}
                      <button 
                        onClick={() => deleteAlarm(alarm.id)}
                        className="absolute -right-2 -top-2 w-6 h-6 rounded-full bg-[#ff453a] border border-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity transform scale-90 hover:scale-100 shadow-md z-10"
                      >
                        <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                          <path d="M6 6l12 12M18 6l-12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}

                  {alarms.length === 0 && (
                    <div className="text-gray-500 text-center mt-10">No alarms set.</div>
                  )}
                  
                </div>
              </div>
            )}

            {activeTab === 'stopwatch' && (
              <div className="w-full h-full flex flex-col justify-start items-center py-8">
                
                {/* MAIN DISPLAY */}
                <div className="text-black dark:text-white text-6xl font-light text-center tracking-wider mb-10 w-full tabular-nums">
                  {formatStopwatchTime(elapsed)}
                </div>

                {/* BUTTONS */}
                <div className="flex justify-between w-full max-w-[280px] px-2 mb-8">
                  <button 
                    onClick={isRunning ? handleLap : handleResetStopwatch}
                    className="w-[76px] h-[76px] rounded-full flex items-center justify-center font-medium bg-black/10 dark:bg-[#333333] hover:bg-black/20 dark:hover:bg-[#444444] text-black dark:text-white transition-colors border-2 border-transparent ring-2 ring-black/5 dark:ring-[#333333]"
                  >
                    {isRunning ? 'Lap' : 'Reset'}
                  </button>

                  <button 
                    onClick={isRunning ? handleStopStopwatch : handleStartStopwatch}
                    className={`w-[76px] h-[76px] rounded-full flex items-center justify-center font-medium transition-colors border-2 border-[#1c1c1e] ring-2 ${
                      isRunning 
                        ? 'bg-[#331111] text-[#ff453a] ring-[#331111] hover:bg-[#4c1816]' 
                        : 'bg-[#113311] text-[#32d74b] ring-[#113311] hover:bg-[#1a4a1a]'
                    } active:scale-95 transition-all`}
                  >
                    {isRunning ? 'Stop' : 'Start'}
                  </button>
                </div>

                {/* LAP LIST */}
                <div className="w-full max-w-[280px] flex-1 overflow-y-auto mb-4 border-t border-black/5 dark:border-white/10 pt-2 scrollbar-none">
                  {laps.map((lap, index) => (
                    <div key={index} className="flex justify-between text-black dark:text-white text-lg px-2 py-3 border-b border-black/5 dark:border-white/5">
                      <span className="text-gray-500 dark:text-gray-300 font-medium">Lap {laps.length - index}</span>
                      <span className="tabular-nums font-light">{formatStopwatchTime(lap)}</span>
                    </div>
                  ))}
                </div>

              </div>
            )}

            {activeTab === 'timer' && (
              <div className="w-full h-full min-h-0 flex flex-col justify-center items-center py-4 sm:py-6 gap-1 overflow-hidden">
                
                {/* CIRCULAR PROGRESS RING */}
                {(() => {
                  const progressRatio = duration > 0 ? remaining / duration : 0;
                  const timerDisplay = formatTimerTime(remaining > 0 ? remaining : duration);
                  const timerChars = timerDisplay.length;
                  const timerFontClass = timerChars >= 8
                    ? 'text-[clamp(1.6rem,4vw,2.7rem)]'
                    : timerChars >= 7
                      ? 'text-[clamp(1.9rem,4.8vw,3.1rem)]'
                      : 'text-[clamp(2.3rem,6.2vw,3.9rem)]';
                  let progressColor = 'var(--accent)';
                  let glowStrong = 'drop-shadow(0 0 8px var(--accent))';
                  let glowWeak = 'drop-shadow(0 0 2px var(--accent))';

                  if (progressRatio > 0 && progressRatio < 0.2) {
                    progressColor = '#ff453a';
                    glowStrong = 'drop-shadow(0 0 8px rgba(255,69,58,0.8))';
                    glowWeak = 'drop-shadow(0 0 2px rgba(255,69,58,0.3))';
                  } else if (progressRatio > 0 && progressRatio < 0.4) {
                    progressColor = '#fb923c';
                    glowStrong = 'drop-shadow(0 0 8px rgba(251,146,60,0.8))';
                    glowWeak = 'drop-shadow(0 0 2px rgba(251,146,60,0.3))';
                  }

                  return (
                    <div className="relative flex items-center justify-center mb-5 sm:mb-7">
                      <svg
                        viewBox="0 0 256 256"
                        className={`-rotate-90 transition-all duration-500 ${isFinishing ? 'scale-110 opacity-0' : 'scale-100 opacity-100'}`}
                        style={{
                          width: 'clamp(13rem, 42vh, 16rem)',
                          height: 'clamp(13rem, 42vh, 16rem)',
                        }}
                      >
                        <circle
                          cx="128"
                          cy="128"
                          r="118"
                          stroke="currentColor"
                          strokeOpacity="0.1"
                          strokeWidth="8"
                          fill="none"
                          className="transition-all duration-150"
                          style={{
                            transformOrigin: 'center',
                            transform: tick ? 'scale(1.002)' : 'scale(1)',
                            opacity: tick ? 0.85 : 1,
                          }}
                        />
                        <circle
                          cx="128"
                          cy="128"
                          r="118"
                          stroke={progressColor}
                          strokeWidth="8"
                          fill="none"
                          strokeDasharray={2 * Math.PI * 118}
                          strokeDashoffset={(2 * Math.PI * 118) * (1 - (duration > 0 ? remaining / duration : 0))}
                          strokeLinecap="round"
                          className={tick ? 'scale-[1.01] opacity-90' : 'scale-100 opacity-100'}
                          style={{ 
                            transition: isTimerRunning 
                              ? `transform 100ms ease-out, opacity 100ms ease-out, filter 100ms ease-out, stroke 100ms ease-out`
                              : 'stroke-dashoffset 0.3s ease-out, transform 0.3s ease-out, stroke 0.3s ease-out',
                            transformOrigin: 'center',
                            filter: tick ? glowStrong : glowWeak,
                          }}
                        />
                      </svg>
                      
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4">
                        <span className={`text-black dark:text-white ${timerFontClass} font-light tracking-[0.02em] tabular-nums text-center w-[82%] leading-none`}>
                          {timerDisplay}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* TIME INPUT */}
                {!isTimerRunning && remaining === duration && (
                  <div className="mb-8 flex flex-col items-center gap-2">
                    <label className="text-gray-400 text-sm">Set Timer (Minutes)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="e.g. 5"
                      className="bg-black/5 dark:bg-[#333333] border border-black/5 dark:border-[#444444] rounded-lg px-4 py-2 text-black dark:text-white text-center w-32 focus:outline-none focus:border-[var(--accent)] placeholder-gray-400 dark:placeholder-gray-500 transition-colors appearance-none"
                      value={timerInputValue}
                      maxLength={4}
                      onChange={(e) => handleTimerInputChange(e.target.value)}
                    />
                  </div>
                )}

                {/* BUTTONS */}
                <div className="flex justify-between w-full max-w-[280px] px-2 mt-1">
                  <button 
                    onClick={handleResetTimer}
                    className="w-[76px] h-[76px] rounded-full flex items-center justify-center font-medium bg-black/5 dark:bg-[#333333] hover:bg-black/10 dark:hover:bg-[#444444] text-black dark:text-white transition-colors border-2 border-transparent ring-2 ring-black/5 dark:ring-[#333333]"
                  >
                    Reset
                  </button>

                  <button 
                    onClick={isTimerRunning ? handleStopTimer : handleStartTimer}
                    disabled={duration === 0}
                    className={`w-[76px] h-[76px] rounded-full flex items-center justify-center font-medium transition-colors border-2 border-[#1c1c1e] ring-2 ${
                      duration === 0 
                        ? 'bg-[#113311]/50 text-[#32d74b]/50 ring-[#113311]/50 cursor-not-allowed'
                        : isTimerRunning 
                          ? 'bg-[#331111] text-[#ff453a] ring-[#331111] hover:bg-[#4c1816]' 
                          : 'bg-[#113311] text-[#32d74b] ring-[#113311] hover:bg-[#1a4a1a]'
                    }`}
                  >
                    {isTimerRunning ? 'Stop' : 'Start'}
                  </button>
                </div>
                
              </div>
            )}
            
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ADD CITY MODAL */}
      {showAddModal && (
        <div className="absolute inset-0 z-50 bg-black/40 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1c1c1e] border border-black/10 dark:border-white/10 rounded-xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-black/5 dark:border-white/5 font-medium text-black dark:text-white text-center">
              Add City
            </div>
            
            <div className="p-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-gray-400 px-1">City Name</label>
                <input 
                  type="text"
                  value={newCityName}
                  onChange={(e) => setNewCityName(e.target.value)}
                  placeholder="e.g. San Francisco"
                  autoFocus
                  className="w-full bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-lg px-3 py-2 text-black dark:text-white focus:outline-none focus:border-[var(--accent)] transition-colors"
                />
              </div>
              
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-gray-400 px-1">Time Zone</label>
                <div className="relative">
                  <select 
                    value={newCityTimezone}
                    onChange={(e) => setNewCityTimezone(e.target.value)}
                    className="w-full bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-lg px-3 py-2 text-black dark:text-white appearance-none focus:outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                  >
                    {TIMEZONE_OPTIONS.map(tz => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 pointer-events-none">
                    ▼
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex bg-gray-50 dark:bg-[#2c2c2e]/50 border-t border-black/5 dark:border-white/5">
              <button 
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-3 text-gray-500 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium border-r border-black/5 dark:border-white/5"
              >
                Cancel
              </button>
              <button 
                onClick={handleAddCity}
                disabled={!newCityName.trim()}
                className="flex-1 py-3 text-[var(--accent)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD ALARM MODAL */}
      {showAddAlarm && (
        <div className="absolute inset-0 z-50 bg-black/40 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1c1c1e] border border-black/10 dark:border-white/10 rounded-xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-black/5 dark:border-white/5 font-medium text-black dark:text-white text-center">
              Add Alarm
            </div>
            
            <div className="p-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-gray-400 px-1">Time</label>
                <input 
                  type="time"
                  value={newAlarmTime}
                  onChange={(e) => setNewAlarmTime(e.target.value)}
                  className="w-full bg-white dark:bg-black/50 border border-black/10 dark:border-white/10 rounded-lg px-3 py-2 text-black dark:text-white focus:outline-none focus:border-[var(--accent)] transition-colors"
                />
              </div>
              
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-gray-400 px-1">Label</label>
                <input 
                  type="text"
                  value={newAlarmLabel}
                  onChange={(e) => setNewAlarmLabel(e.target.value)}
                  placeholder="e.g. Wake up"
                  className="w-full bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-lg px-3 py-2 text-black dark:text-white focus:outline-none focus:border-[var(--accent)] transition-colors"
                />
              </div>
            </div>
            
            <div className="flex bg-gray-50 dark:bg-[#2c2c2e]/50 border-t border-black/5 dark:border-white/5">
              <button 
                onClick={() => setShowAddAlarm(false)}
                className="flex-1 py-3 text-gray-500 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium border-r border-black/5 dark:border-white/5"
              >
                Cancel
              </button>
              <button 
                onClick={handleAddAlarm}
                disabled={!newAlarmTime}
                className="flex-1 py-3 text-[var(--accent)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE ALARM TRIGGER MODAL */}
      {activeAlarm && (
        <div className="absolute inset-0 z-[100] bg-black/50 dark:bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1c1c1e] border border-black/10 dark:border-white/10 rounded-2xl w-full max-w-xs shadow-2xl overflow-hidden flex flex-col items-center p-6 gap-6 animate-in zoom-in duration-300">
            <div className="w-16 h-16 rounded-3xl bg-[var(--accent)]/20 flex items-center justify-center animate-pulse">
              <ClockIcon size={38} />
            </div>
            
            <div className="text-center flex flex-col gap-1">
              <div className="text-black dark:text-white text-4xl font-medium tracking-tight tabular-nums">{activeAlarm.time}</div>
              <div className="text-gray-500 dark:text-gray-400 text-lg">{activeAlarm.label}</div>
            </div>
            
            <button 
              onClick={() => setActiveAlarm(null)}
              className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-95 transition-all text-white rounded-xl font-medium shadow-lg shadow-[var(--accent)]/20"
            >
              Stop
            </button>
          </div>
        </div>
      )}

    </div>
  );
}


