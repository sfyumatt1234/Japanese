import { isTTSSupported, speakJapanese } from '../lib/tts';

interface Props {
  text: string;
  label?: string;
  rate?: number;
  size?: 'sm' | 'md';
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export default function SpeakButton({
  text,
  label,
  rate,
  size = 'md',
  className = '',
  onClick,
}: Props) {
  const supported = isTTSSupported();
  const sizing =
    size === 'sm'
      ? 'h-7 w-7 text-xs'
      : 'h-9 px-3 text-sm gap-1.5';

  return (
    <button
      type="button"
      disabled={!supported}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
        speakJapanese(text, { rate });
      }}
      title={supported ? `再生: ${text}` : 'TTS not supported in this browser'}
      aria-label={`Play audio for ${text}`}
      className={`inline-flex items-center justify-center rounded-full
        bg-sakura-500 text-white shadow-sm
        hover:bg-sakura-600 active:scale-95
        disabled:bg-slate-300 disabled:cursor-not-allowed
        transition ${sizing} ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
        className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'}
      >
        <path d="M8 5v14l11-7z" />
      </svg>
      {label && size !== 'sm' && <span>{label}</span>}
    </button>
  );
}
