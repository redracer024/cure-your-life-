/**
 * Login / signup intent regression coverage.
 *
 * Guards the separation between "sign in" and "create account":
 *  - a failed sign-in must never fall through into account creation
 *  - the UI exposes two explicit intents with honest button labels
 *  - pending email verification is reported as pending, not signed in
 *  - sign-in errors suggest the explicit create-account path
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed++;
    return;
  }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const root = process.cwd();
const authHookSrc = readFileSync(join(root, 'src/hooks/useAuthState.ts'), 'utf8');
const authSectionSrc = readFileSync(join(root, 'src/components/AuthSection.tsx'), 'utf8');

// --- The hook: intent is explicit and branches are exclusive -----------------
assert('1. hook declares AuthIntent type', authHookSrc.includes("export type AuthIntent = 'signin' | 'signup';"));
assert('2. hook keeps intent in state', authHookSrc.includes("useState<AuthIntent>('signin')"));
assert('3. hook exposes setAuthIntent', authHookSrc.includes('setAuthIntent'));

const signupBlock = authHookSrc.slice(
  authHookSrc.indexOf("if (authIntent === 'signup')"),
  authHookSrc.indexOf('// Explicit sign-in only.'),
);
assert('4. signup branch is explicit', signupBlock.includes('supabase.auth.signUp('));
assert('5. signup branch does not call signInWithPassword', !signupBlock.includes('signInWithPassword'));

const signinBlock = authHookSrc.slice(authHookSrc.indexOf('// Explicit sign-in only.'));
assert('6. sign-in branch calls signInWithPassword', signinBlock.includes('supabase.auth.signInWithPassword('));
assert(
  '7. sign-in branch never calls signUp (no fall-through on failure)',
  !signinBlock.includes('signUp(') && !signinBlock.includes('supabase.auth.signUp'),
);
assert(
  '8. sign-in failure reports instead of creating',
  signinBlock.includes('Sign-in failed') && signinBlock.includes('Create account'),
);
assert(
  '9. pending verification reported as pending',
  authHookSrc.includes('Check your email to confirm your address before signing in'),
);
assert(
  '10. no unconditional combined Login/Create flow remains',
  !authHookSrc.includes('Login / Create') && !authHookSrc.includes('const login = await supabase.auth.signInWithPassword({ email, password: authPassword });\n\n      if (!login.error)'),
);

// --- The UI: two explicit intents with honest labels ------------------------
assert('11. UI has a Create account intent button', authSectionSrc.includes("auth.setAuthIntent('signup')"));
assert('12. UI has a Sign in intent button', authSectionSrc.includes("auth.setAuthIntent('signin')"));
assert(
  '13. submit label reflects intent',
  authSectionSrc.includes("auth.authIntent === 'signup' ? 'Create account' : 'Sign in'"),
);
assert('14. combined Login/Create label is gone', !authSectionSrc.includes("'Login / Create'"));
assert(
  '15. create-account path mentions email confirmation',
  authSectionSrc.includes('confirmation') || authSectionSrc.includes('confirm'),
);

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
