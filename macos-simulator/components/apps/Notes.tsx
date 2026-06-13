import React, { useState, useEffect } from 'react';

type NoteTask = {
  id: string;
  text: string;
  completed: boolean;
};

type Note = {
  id: string;
  title: string;
  content: string;
  timestamp: number;
  tasks?: NoteTask[];
};

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => {
    // Migration and Loading
    const saved = localStorage.getItem('macos-notes-multi');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setNotes(parsed);
        if (parsed.length > 0) setActiveNoteId(parsed[0].id);
      } catch (e) {
        console.error("Failed to parse notes", e);
      }
    } else {
      // Legacy note load fallback
      const legacySaved = localStorage.getItem('macos-notes-content');
      if (legacySaved) {
        const legacyNote = { 
          id: Date.now().toString(), 
          title: legacySaved.split('\n')[0].substring(0, 40) || 'New Note', 
          content: legacySaved, 
          timestamp: Date.now(),
          tasks: []
        };
        setNotes([legacyNote]);
        setActiveNoteId(legacyNote.id);
      }
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('macos-notes-multi', JSON.stringify(notes));
    }
  }, [notes, isLoaded]);

  const handleCreateNote = () => {
    const newNote: Note = {
      id: Date.now().toString(),
      title: 'New Note',
      content: '',
      timestamp: Date.now(),
      tasks: []
    };
    setNotes([newNote, ...notes]);
    setActiveNoteId(newNote.id);
  };

  const handleDeleteNote = (idToDel: string) => {
    const updatedNotes = notes.filter(n => n.id !== idToDel);
    setNotes(updatedNotes);
    if (activeNoteId === idToDel) {
      setActiveNoteId(updatedNotes.length > 0 ? updatedNotes[0].id : null);
    }
  };

  const handleContentChange = (content: string) => {
    const title = content.trim().split('\n')[0].substring(0, 40) || 'New Note';
    setNotes(prev => prev.map(n => n.id === activeNoteId ? { ...n, content, title, timestamp: Date.now() } : n));
  };

  // Checklist Actions
  const handleAddTask = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && newTaskText.trim() !== '') {
      setNotes(prev => prev.map(n => {
        if (n.id === activeNoteId) {
          const newTasks = [...(n.tasks || []), { id: Date.now().toString(), text: newTaskText.trim(), completed: false }];
          return { ...n, tasks: newTasks, timestamp: Date.now() };
        }
        return n;
      }));
      setNewTaskText('');
    }
  };

  const handleToggleTask = (taskId: string) => {
    setNotes(prev => prev.map(n => {
      if (n.id === activeNoteId) {
        const newTasks = (n.tasks || []).map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
        return { ...n, tasks: newTasks, timestamp: Date.now() };
      }
      return n;
    }));
  };

  const handleRemoveTask = (taskId: string) => {
    setNotes(prev => prev.map(n => {
      if (n.id === activeNoteId) {
        const newTasks = (n.tasks || []).filter(t => t.id !== taskId);
        return { ...n, tasks: newTasks, timestamp: Date.now() };
      }
      return n;
    }));
  };

  const activeNote = notes.find(n => n.id === activeNoteId);

  if (!isLoaded) return null; // Avoid hydration mismatch

  return (
    <div className="w-full h-full flex flex-row bg-white dark:bg-[#1e1e1e] transition-colors duration-300">
      {/* Sidebar List */}
      <div className="w-[240px] border-r border-black/5 dark:border-white/5 bg-[#f4f4f4] dark:bg-[#252526] flex flex-col select-none relative z-10 transition-colors">
        {/* Header Options */}
        <div className="h-12 px-4 flex items-center justify-between shrink-0">
           <h3 className="font-semibold text-[11px] text-gray-400 dark:text-gray-500 uppercase tracking-wider">iCloud Notes</h3>
           <button 
             onClick={handleCreateNote}
             className="text-gray-400 hover:text-gray-800 dark:hover:text-white transition-colors cursor-pointer p-1 rounded hover:bg-gray-200 dark:hover:bg-white/10"
             title="Create Note"
           >
             <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
               <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
               <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
             </svg>
           </button>
        </div>
        
        {/* Notes Feed */}
        <div className="flex-1 overflow-y-auto w-full px-3 py-1 space-y-1 custom-scrollbar">
          {notes.length === 0 ? (
            <div className="text-center text-[13px] text-gray-500 mt-10 px-4">Creating a note will store it safely below.</div>
          ) : notes.map(note => (
            <div 
              key={note.id}
              onClick={() => setActiveNoteId(note.id)}
              className={`px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                activeNoteId === note.id 
                  ? 'text-white shadow-sm' 
                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'
              }`}
              style={activeNoteId === note.id ? { backgroundColor: 'var(--accent)' } : {}}
            >
              <div className={`font-semibold text-[13px] tracking-tight truncate ${activeNoteId === note.id ? 'text-white' : 'text-gray-800 dark:text-gray-200'}`}>
                {note.title}
              </div>
              <div className={`text-[11.5px] truncate mt-0.5 ${activeNoteId === note.id ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'}`}>
                {new Date(note.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} 
                <span className="mx-1.5 opacity-50">•</span> 
                {note.content.length > 0 ? (note.content.split('\n')[1] || 'Additional text') : 'No additional text'}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Main Typing Area */}
      <div className="flex-1 p-6 sm:p-10 relative flex flex-col bg-white dark:bg-[#1e1e1e]">
          {activeNote ? (
            <div key={activeNote.id} className="w-full h-full flex flex-col animate-in fade-in zoom-in-95 duration-300">
              <div className="flex justify-between items-center mb-6">
                <div className="text-[12px] text-gray-400 font-medium font-sans cursor-default select-none flex-1 text-center pl-8">
                   {new Date(activeNote.timestamp).toLocaleString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })} at {new Date(activeNote.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <button 
                  onClick={() => handleDeleteNote(activeNote.id)}
                  className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors cursor-pointer"
                  title="Delete Note"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
              </div>

              {/* Freeform Text */}
              <textarea 
                className="flex-[0.6] w-full bg-transparent resize-none outline-none text-gray-800 dark:text-gray-200 placeholder-gray-300 dark:placeholder-gray-600/50 leading-relaxed text-[15px] custom-scrollbar mb-4 focus-visible:outline-none rounded-lg p-2 transition-shadow"
                placeholder="Start typing..."
                value={activeNote.content}
                onChange={(e) => handleContentChange(e.target.value)}
                spellCheck={false}
                autoFocus
              />

              {/* Checklists */}
              <div className="flex-[0.4] border-t border-gray-100 dark:border-white/10 pt-4 flex flex-col min-h-[150px]">
                <div className="text-xs font-semibold text-gray-400 tracking-wider uppercase mb-3 flex items-center gap-2">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
                  Checklist
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-2">
                  {(activeNote.tasks || []).map(task => (
                    <div key={task.id} className="flex items-center group gap-3">
                      <button 
                        onClick={() => handleToggleTask(task.id)}
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors shrink-0 ${task.completed ? 'border-transparent' : 'border-gray-300 dark:border-gray-600'}`}
                        style={task.completed ? { backgroundColor: 'var(--accent)' } : {}}
                      >
                        {task.completed && <svg viewBox="0 0 24 24" width="10" height="10" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                      </button>
                      <span className={`flex-1 text-[14px] truncate transition-colors ${task.completed ? 'text-gray-400 dark:text-gray-600 line-through' : 'text-gray-700 dark:text-gray-300'}`}>
                        {task.text}
                      </span>
                      <button 
                        onClick={() => handleRemoveTask(task.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-gray-300 hover:text-red-500 transition-all shrink-0"
                      >
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      </button>
                    </div>
                  ))}
                  
                  {/* Add new task input */}
                  <div className="flex items-center gap-3 pt-2">
                    <div className="w-4 h-4 rounded-full border border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center text-gray-400 shrink-0">
                      <svg viewBox="0 0 24 24" width="10" height="10" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    </div>
                    <input 
                      type="text"
                      className="flex-1 bg-transparent text-[14px] outline-none text-gray-600 dark:text-gray-400 placeholder-gray-300 dark:placeholder-gray-600 focus-visible:outline-none rounded px-1 transition-shadow"
                      placeholder="List item..."
                      value={newTaskText}
                      onChange={(e) => setNewTaskText(e.target.value)}
                      onKeyDown={handleAddTask}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="m-auto flex flex-col items-center justify-center opacity-40 select-none pointer-events-none">
              <svg viewBox="0 0 64 64" className="w-16 h-16 mb-4 drop-shadow-md">
                <rect x="12" y="10" width="40" height="46" rx="4" fill="#EAB308" />
                <path d="M 12 20 H 52" stroke="#CA8A04" strokeWidth="4" />
              </svg>
              <div className="text-gray-500 dark:text-gray-400 text-sm font-medium tracking-wide">
                No Note Selected
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
