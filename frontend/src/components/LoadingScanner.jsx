import { ShieldCheck } from 'lucide-react';

export default function LoadingScanner({ label = 'Running static & AI security analysis...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="relative flex items-center justify-center w-16 h-16">
        <div className="absolute inset-0 rounded-full border-2 border-cyan-500/30 animate-ping" />
        <div className="absolute inset-1 rounded-full border-2 border-t-cyan-400 border-r-purple-500 border-b-transparent border-l-transparent animate-spin" />
        <ShieldCheck className="w-7 h-7 text-cyan-400" />
      </div>
      <p className="mt-4 text-sm font-medium text-cyan-300 animate-pulse">{label}</p>
    </div>
  );
}

