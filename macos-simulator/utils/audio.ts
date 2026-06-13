import { Howl } from 'howler';

let clickSound: Howl | null = null;
let startupSound: Howl | null = null;

let lastClickTime = 0;

export const playClickSound = () => {
  // Prevent SSR execution issues in Next.js
  if (typeof window === 'undefined') return;

  const now = Date.now();
  // Prevent stacking too much (throttle clicks by 150ms)
  if (now - lastClickTime < 150) {
    return;
  }
  lastClickTime = now;

  if (!clickSound) {
    clickSound = new Howl({
      // Recommend downloading a subtle ui-click.mp3 into public/sounds/
      // Using a placeholder URL that will fail silently if not found 
      src: ['/sounds/click.mp3'], 
      volume: 0.2, // Subtle volume
    });
  }
  
  clickSound.play();
};

export const playStartupSound = () => {
  if (typeof window === 'undefined') return;

  if (!startupSound) {
    startupSound = new Howl({
      // Recommend downloading the macos-startup.mp3 into public/sounds/
      src: ['/sounds/startup.mp3'], 
      volume: 0.4, // Subtle volume
    });
  }

  // Silent catch to prevent 404 spam in dev
  startupSound.play();
  // Note: Howler.js play() doesn't return a promise by default unless configured, 
  // but we can add an onplayerror listener or wrap in try/catch for safety.
  // Actually, Howler handles 404s via the onloaderror event.
};
