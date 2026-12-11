import { LoaderCircle } from 'lucide-react';

export function Spinner({ className = 'h-4 w-4' }) {
  return <LoaderCircle className={`animate-spin ${className}`} aria-hidden="true" />;
}

// Centered spinner used while a page's data is loading.
export function PageLoader({ label = 'Loading…', fullScreen = false }) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${
        fullScreen ? 'min-h-screen' : 'py-24'
      }`}
    >
      <Spinner className="h-7 w-7 text-indigo-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
