import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-screen w-screen bg-[#000000] text-[#d8d8d8] font-mono p-6 text-center">
      <h1 className="text-xl font-bold text-[#ff00ff] mb-2">404 — Area Not Found</h1>
      <p className="text-sm text-[#0000d8] mb-6">
        You wandered off the Brackenford path.
      </p>
      <Link
        href="/"
        className="px-4 py-2 rounded bg-[#0000d8] hover:bg-[#0000d8] border border-[#0000d8] text-[#00ff00] text-sm"
      >
        Return to Farm
      </Link>
    </div>
  );
}
