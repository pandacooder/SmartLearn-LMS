export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="h-10 w-10 rounded-full border-4 border-blue-200 border-t-blue-600 dark:border-slate-700 dark:border-t-purple-500 animate-spin" />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        {content}
      </div>
    );
  }
  return content;
}
