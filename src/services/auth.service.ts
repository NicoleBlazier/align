import { supabase } from '../lib/supabase';

export class CaptchaRequiredError extends Error {
  constructor() {
    super('Visitor verification is required.');
    this.name = 'CaptchaRequiredError';
  }
}

const expiredSessionCodes = new Set([
  'session_not_found',
  'session_expired',
  'user_not_found',
  'refresh_token_not_found',
  'refresh_token_already_used',
  'bad_jwt',
]);

function isExpiredSession(error: { code?: string; name?: string }) {
  return expiredSessionCodes.has(error.code ?? '') || error.name === 'AuthSessionMissingError';
}

async function clearExpiredSession() {
  const { error } = await supabase.auth.signOut({
    scope: 'local',
  });

  if (error && !isExpiredSession(error)) {
    throw new Error(error.message);
  }
}

async function initializeSession(captchaToken?: string) {
  const { data, error } = await supabase.auth.getSession();

  let session = data.session;

  if (error) {
    if (!isExpiredSession(error)) {
      throw new Error(error.message);
    }

    await clearExpiredSession();
    session = null;
  }

  if (session) {
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError) {
      if (!isExpiredSession(userError)) {
        throw new Error(userError.message);
      }

      await clearExpiredSession();
      session = null;
    } else if (!userData.user) {
      await clearExpiredSession();
      session = null;
    }
  }

  if (!session) {
    if (!captchaToken) {
      throw new CaptchaRequiredError();
    }

    const result = await supabase.auth.signInAnonymously({
      options: {
        captchaToken,
      },
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    session = result.data.session;
  }

  if (!session) {
    throw new Error('Unable to establish a visitor session.');
  }

  const { data: workspaceId, error: workspaceError } = await supabase.rpc(
    'initialize_demo_workspace',
  );

  if (workspaceError) {
    throw new Error(workspaceError.message);
  }

  if (!workspaceId || typeof workspaceId !== 'string') {
    throw new Error('Unable to initialize the demo workspace.');
  }

  return {
    userId: session.user.id,
    workspaceId,
  };
}

let initializationPromise: ReturnType<typeof initializeSession> | null = null;

export function initializeDemoSession(captchaToken?: string) {
  if (!initializationPromise) {
    initializationPromise = initializeSession(captchaToken).finally(() => {
      initializationPromise = null;
    });
  }

  return initializationPromise;
}
