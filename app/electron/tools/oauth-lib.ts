/*
 * Signing in to a connector (OAuth, as MCP defines it): the provider the MCP SDK asks for its client and tokens.
 * Shared by the Mac (connectors.ts, loopback redirect) and the phone (mobile/api.ts, redirect through a web page):
 * no Node or Electron here.
 */
import type { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';

/** What a connector keeps about its sign-in, encrypted with its other secrets (and synced to the other device). */
export type OAuthState = {
  /** The client this app registered (dynamic registration), with the redirect it registered. */
  client?: { client_id: string; client_secret?: string; redirect_uris?: string[]; [k: string]: unknown };
  tokens?: { access_token: string; refresh_token?: string; [k: string]: unknown };
  /** A client the person brought (Settings → Add → Advanced), used instead of registering one. */
  clientId?: string;
  clientSecret?: string;
};

export const CLIENT_NAME = 'Clickwhisper';

/**
 * The provider for one connector. `save` stores the state after every change (new tokens after a refresh too).
 * `signIn` is set only while the person signs in: then the browser opens and the PKCE verifier is kept in memory.
 * Without it the provider only uses and refreshes the saved tokens; a connector that needs a new sign-in reports
 * 401, and the app shows "Sign in".
 */
export function authProvider(state: OAuthState, save: (s: OAuthState) => void, redirect: string,
  signIn?: { open(url: URL): void; state: string }): OAuthClientProvider {
  let verifier = '';
  const secret = !!state.clientSecret;
  return {
    get redirectUrl() { return redirect; },
    get clientMetadata() {
      return {
        client_name: CLIENT_NAME, client_uri: 'https://github.com/Veviloos/clickwhisper-apps', redirect_uris: [redirect],
        grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'],
        token_endpoint_auth_method: secret ? 'client_secret_post' : 'none',
      };
    },
    state: () => signIn?.state ?? '',
    clientInformation() {
      if (state.clientId) return { client_id: state.clientId, ...(state.clientSecret ? { client_secret: state.clientSecret } : {}) };
      return state.client; // none at a sign-in (the app clears it): the SDK registers a new one
    },
    saveClientInformation(c) { state.client = c as OAuthState['client']; save(state); },
    tokens: () => state.tokens as any,
    saveTokens(t) { state.tokens = t as OAuthState['tokens']; save(state); },
    redirectToAuthorization(url) { signIn?.open(url); },
    saveCodeVerifier(v) { verifier = v; },
    codeVerifier: () => verifier,
    // Not deleted here: a rejected token on one device would otherwise sign the other one out too. A new sign-in replaces them.
    invalidateCredentials() {},
  };
}

/** The code and state from the address the sign-in page sent the browser back to; an error the server gave, as text. */
export function callbackOf(url: string): { code: string; state: string } | { error: string } {
  const q = new URL(url).searchParams;
  const error = q.get('error');
  if (error) return { error: q.get('error_description') || error };
  const code = q.get('code');
  if (!code) return { error: 'The sign-in page sent no code back.' };
  return { code, state: q.get('state') ?? '' };
}

export const randomState = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
