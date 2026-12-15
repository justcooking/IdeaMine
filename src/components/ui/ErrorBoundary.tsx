import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

function isChunkLoadError(error: Error | null): boolean {
  if (!error) return false;
  const msg = `${error.name} ${error.message}`.toLowerCase();
  return (
    msg.includes('dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('chunkloaderror') ||
    msg.includes('importing a module script failed')
  );
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('IdeaMine ErrorBoundary caught an error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const chunkError = isChunkLoadError(this.state.error);

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#ededec] dark:bg-[#0e0e10] px-4 py-12 text-[#141414] dark:text-[#f4f4f2]">
        <div className="w-full max-w-md rounded-[20px] border border-black/8 dark:border-white/10 bg-[#f6f6f5] dark:bg-[#161618] p-7 text-center space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#dc2626]/10 text-[#dc2626] dark:text-[#e5484d]">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-editorial text-xl font-medium">
              {chunkError ? 'A newer version is available' : 'Something went wrong'}
            </h1>
            <p className="text-sm text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
              {chunkError
                ? 'IdeaMine was updated while this tab was open. Reload to load the latest files.'
                : this.state.error?.message ||
                  'An unexpected error occurred while rendering this view.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-2">
            {!chunkError && (
              <Button variant="secondary" onClick={this.handleReset}>
                Try Again
              </Button>
            )}
            <Button onClick={this.handleReload}>
              <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
              <span>Reload Page</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
