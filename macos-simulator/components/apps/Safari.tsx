import React, { useState, useRef, useEffect } from 'react';

export default function Safari() {
  const [urlInput, setUrlInput] = useState('https://www.apple.com');
  const [currentUrl, setCurrentUrl] = useState('https://www.apple.com');
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const loadTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    
    // 4.5s timeout for fallback if iframe completely blocks load
    loadTimeoutRef.current = setTimeout(() => {
      setHasError(true);
      setIsLoading(false);
    }, 4500);

    return () => {
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    };
  }, [currentUrl]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      let finalUrl = urlInput.trim();
      
      if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
        finalUrl = 'https://' + finalUrl;
      }
      
      setCurrentUrl(finalUrl);
      setUrlInput(finalUrl);
    }
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
  };

  return (
    <div className="w-full h-full flex flex-col bg-white dark:bg-[#1e1e1e]">
      {/* Safari Top Bar */}
      <div className="h-12 border-b border-gray-200 dark:border-white/10 bg-gray-100/90 dark:bg-[#2d2d2d] flex items-center px-4 gap-4 z-10 select-none">
        {/* Navigation Buttons */}
        <div className="flex gap-1 text-gray-500 dark:text-gray-400">
          <button className="p-1 hover:text-gray-800 dark:hover:text-white transition-colors focus:outline-none cursor-pointer rounded-md hover:bg-gray-200 dark:hover:bg-white/10">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button className="p-1 hover:text-gray-800 dark:hover:text-white transition-colors focus:outline-none cursor-pointer rounded-md hover:bg-gray-200 dark:hover:bg-white/10">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>

        {/* Address Bar */}
        <div className="flex-1 max-w-xl mx-auto flex items-center relative group">
          <input
            type="text"
            className="w-full h-[28px] rounded-lg bg-white dark:bg-[#1e1e1e] border border-gray-300 dark:border-gray-700 px-8 text-[13px] text-center text-gray-700 dark:text-gray-200 focus:text-left focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all font-medium tracking-wide shadow-sm"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
          />
          
          <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 group-focus-within:opacity-0 transition-opacity">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2C9.243 2 7 4.243 7 7V10H6C4.895 10 4 10.895 4 12V20C4 21.105 4.895 22 6 22H18C19.105 22 20 21.105 20 20V12C20 10.895 19.105 10 18 10H17V7C17 4.243 14.757 2 12 2ZM9 7C9 5.346 10.346 4 12 4C13.654 4 15 5.346 15 7V10H9V7ZM12 18C10.895 18 10 17.105 10 16C10 14.895 10.895 14 12 14C13.105 14 14 14.895 14 16C14 17.105 13.105 18 12 18Z"/></svg>
          </div>

          {isLoading ? (
             <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-[3px] border-gray-300 dark:border-gray-600 border-t-gray-600 dark:border-t-gray-300 rounded-full animate-spin"></div>
             </div>
          ) : (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 transition-opacity opacity-0 group-hover:opacity-100 cursor-pointer" onClick={() => { setCurrentUrl(urlInput); setHasError(false); }}>
               <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2v6h-6M3 12a9 9 0 1 0 2.6-6.4L21 8" /></svg>
            </div>
          )}
        </div>
        
        <div className="w-12"></div>
      </div>

      {/* Browser Base View */}
      <div className="flex-1 bg-white relative">
        {!hasError && (
          <iframe
            ref={iframeRef}
            src={currentUrl}
            className={`w-full h-full border-none transition-opacity duration-300 ${isLoading ? 'opacity-50' : 'opacity-100'}`}
            title="Safari Browser Instance"
            onLoad={handleIframeLoad}
            sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
          />
        )}
        
        {hasError && (
          <div className="absolute inset-0 flex flex-col items-center pt-20 px-8 text-center bg-[#fbfbfd] dark:bg-[#1e1e1e] animate-in fade-in duration-300 overflow-y-auto">
            <div className="w-16 h-16 mb-4 text-gray-400">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
            </div>
            <h2 className="text-xl font-medium text-gray-800 dark:text-gray-200 mb-2">Safari Cannot Open the Page</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm max-w-md leading-relaxed mb-8">
              The server for <span className="font-semibold text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-white/10 px-1 py-0.5 rounded">{currentUrl}</span> may be protecting its content from being embedded (X-Frame-Options) or the site cannot be reached.
            </p>
            
            <div className="bg-white dark:bg-black/20 rounded-xl border border-gray-200 dark:border-white/5 p-6 w-full max-w-md text-left shadow-sm">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Working Demos</h3>
              <div className="flex flex-col gap-2">
                {[
                  { name: 'Wikipedia', url: 'https://www.wikipedia.org' },
                  { name: 'Bing Search', url: 'https://www.bing.com' },
                  { name: 'Example Domain', url: 'https://example.com' }
                ].map(site => (
                  <button 
                    key={site.url}
                    onClick={() => {
                      setUrlInput(site.url);
                      setCurrentUrl(site.url);
                    }}
                    className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/5 hover:border-blue-400 dark:hover:border-blue-500/50 hover:shadow-md active:scale-[0.98] transition-all group"
                  >
                    <span className="font-medium text-blue-600 dark:text-blue-400">{site.name}</span>
                    <span className="text-xs text-gray-400 group-hover:text-blue-500 transition-colors">Test Link &rarr;</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
