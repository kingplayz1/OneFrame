import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[75vh] bg-[#050505] text-white flex items-center justify-center px-6 py-20">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="text-xs font-mono uppercase tracking-[0.3em] text-zinc-500">
          Error 404
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
          Page not found
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          The page you are looking for doesn&apos;t exist, was moved, or is no longer available.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors"
          >
            Back to Home
          </Link>
          <Link
            href="/projects"
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-white/[0.06] border border-white/[0.12] text-white text-xs font-medium hover:bg-white/[0.1] transition-colors"
          >
            Explore Projects
          </Link>
        </div>
      </div>
    </div>
  );
}
