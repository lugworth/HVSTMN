'use client';

import React from 'react';
import { formatFriendlyCloudError } from '@/src/lib/firestoreErrors';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: formatFriendlyCloudError(error),
    };
  }

  componentDidCatch(error: unknown) {
    console.error('GLADE ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="fixed inset-0 bg-[#000000] text-[#d8d8d8] flex flex-col items-center justify-center p-6 text-center font-mono z-50"
        >
          <div className="border border-[#00ffff] bg-[#000000] shadow-[inset_0_0_0_2px_#0000ff] max-w-md w-full p-6">
            <div className="text-[#ffff00] text-lg font-bold mb-3 tracking-wider">GLADE ENCOUNTERED AN ERROR</div>
            <p className="text-[#d8d8d8] text-sm mb-5 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-[#0000ff] hover:bg-[#0000ff] text-[#ffffff] border border-[#00ffff] px-5 py-2 font-mono text-sm cursor-pointer"
            >
              Reload GLADE
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
