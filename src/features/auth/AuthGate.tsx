import { useEffect, useState, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';
import { useWorkspaceStore } from '../../stores/workspace.store';
import './AuthGate.css';

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

export default function AuthGate({ children }: { children: ReactNode }) {
  const status = useWorkspaceStore((state) => state.status);
  const error = useWorkspaceStore((state) => state.error);
  const initialize = useWorkspaceStore((state) => state.initialize);

  const [captchaError, setCaptchaError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (status === 'error') {
    return (
      <main className="auth-screen">
        <span className="brand-mark">a</span>

        <h1>Unable to connect to Align</h1>

        <p className="text-error" role="alert">
          {error}
        </p>

        <button
          type="button"
          className="auth-retry-button"
          onClick={() => {
            setCaptchaError(null);
            setAttempt((value) => value + 1);
            void initialize();
          }}
        >
          Try again
        </button>
      </main>
    );
  }

  if (status === 'verification_required') {
    return (
      <main className="auth-screen">
        <span className="brand-mark">a</span>

        <h1>Welcome to Align</h1>

        <p className="text-muted">Your projects, tasks and team in one workspace.</p>

        {siteKey ? (
          <div className="auth-verification">
            <Turnstile
              key={attempt}
              siteKey={siteKey}
              options={{
                theme: 'dark',
                size: 'flexible',
              }}
              onSuccess={(token) => {
                setCaptchaError(null);
                void initialize(token);
              }}
              onError={() => {
                setCaptchaError('Verification failed. Please try again.');
              }}
              onExpire={() => {
                setCaptchaError('Verification expired. Please try again.');
              }}
            />

            {captchaError && (
              <>
                <p className="text-error" role="alert">
                  {captchaError}
                </p>

                <button
                  type="button"
                  className="auth-retry-button"
                  onClick={() => {
                    setCaptchaError(null);
                    setAttempt((value) => value + 1);
                  }}
                >
                  Retry verification
                </button>
              </>
            )}
          </div>
        ) : (
          <p className="text-error" role="alert">
            Visitor verification is not configured.
          </p>
        )}

        <p className="text-muted auth-verification-note">
          We'll create a private demo workspace for your visit. No registration is required. Demo
          data is retained for up to 30 days.
        </p>
      </main>
    );
  }

  if (status !== 'ready') {
    return (
      <main className="auth-screen" role="status" aria-live="polite">
        <span className="brand-mark">a</span>

        <h1>Preparing your workspace</h1>

        <LoaderCircle className="auth-spinner" size={28} />

        <p className="text-muted">Setting up your Align demo experience...</p>
      </main>
    );
  }

  return <>{children}</>;
}
