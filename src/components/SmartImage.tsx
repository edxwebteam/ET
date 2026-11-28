import {Plane} from 'lucide-react';
import {useState} from 'react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SmartImage({src, alt, className = '', fallbackLabel}: SmartImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 text-slate-200 ${className}`}
      >
        <Plane className="h-9 w-9 text-blue-300" strokeWidth={1.5} />
        {fallbackLabel && <span className="text-sm font-medium text-slate-300">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
