# Mobile Auth Integration — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire the mobile AuthScreen to Convex password auth so users can sign in/up and access online mode.

**Architecture:** Install `@convex-dev/auth`, use `useAuthActions()` hook in AuthScreen to call `signIn("password", ...)`. Auto-try sign-in, fall back to sign-up. SplashScreen already routes based on `isAuthenticated`.

**Tech Stack:** React Native (Expo 55), Convex, @convex-dev/auth, i18next

**Spec:** `docs/superpowers/specs/2026-03-21-mobile-auth-design.md`

---

## File Structure

### Files to Modify
- `mobile/package.json` — add `@convex-dev/auth` dependency
- `mobile/src/screens/AuthScreen.tsx` — wire real auth calls
- `mobile/src/i18n/en.json` — add 3 new auth keys
- `mobile/src/i18n/ar.json` — add 3 new Arabic translations

---

## Task 1: Install @convex-dev/auth Dependency

**Files:**
- Modify: `mobile/package.json`

- [ ] **Step 1: Add the dependency**

```bash
cd mobile && pnpm add @convex-dev/auth
```

This installs `@convex-dev/auth` which provides the `useAuthActions()` hook.

- [ ] **Step 2: Verify installation**

```bash
cd mobile && node -e "require.resolve('@convex-dev/auth/react')" && echo "OK"
```

- [ ] **Step 3: Commit**

```bash
git add mobile/package.json pnpm-lock.yaml
git commit -m "chore: add @convex-dev/auth to mobile dependencies"
```

---

## Task 2: Add Auth i18n Keys

**Files:**
- Modify: `mobile/src/i18n/en.json`
- Modify: `mobile/src/i18n/ar.json`

- [ ] **Step 1: Add new English keys**

In `mobile/src/i18n/en.json`, add these keys to the existing `"auth"` section (merge, don't overwrite):

```json
"auth": {
  ... existing keys ...,
  "invalidCredentials": "Invalid username or password.",
  "signUpSuccess": "Account created!",
  "usernameRules": "3-24 characters, letters, numbers, underscores"
}
```

- [ ] **Step 2: Add Arabic translations**

In `mobile/src/i18n/ar.json`, add to the `"auth"` section:

```json
"auth": {
  ... existing keys ...,
  "invalidCredentials": "اسم المستخدم أو كلمة المرور غير صحيحة.",
  "signUpSuccess": "تم إنشاء الحساب!",
  "usernameRules": "٣-٢٤ حرفاً، أحرف وأرقام وشرطات سفلية"
}
```

- [ ] **Step 3: Commit**

```bash
git add mobile/src/i18n/en.json mobile/src/i18n/ar.json
git commit -m "feat: add auth i18n keys (invalidCredentials, signUpSuccess, usernameRules)"
```

---

## Task 3: Wire AuthScreen to Convex Auth

**Files:**
- Modify: `mobile/src/screens/AuthScreen.tsx`

- [ ] **Step 1: Read the current AuthScreen**

Read `mobile/src/screens/AuthScreen.tsx` (181 lines). It has a working form with username/password inputs, loading state, and error display. The `handleSignIn` function currently throws `"Auth not yet wired"`.

- [ ] **Step 2: Import useAuthActions**

Add at the top of the file:

```typescript
import { useAuthActions } from "@convex-dev/auth/react";
```

- [ ] **Step 3: Add useAuthActions hook inside the component**

Inside the `AuthScreen` component, after the existing `useState` hooks:

```typescript
const { signIn } = useAuthActions();
```

- [ ] **Step 4: Add username validation function**

Before `handleSignIn`, add:

```typescript
function validateUsername(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < 3 || trimmed.length > 24) return t("auth.usernameRules");
  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) return t("auth.usernameRules");
  return null;
}
```

- [ ] **Step 5: Replace handleSignIn with real auth logic**

Replace the entire `handleSignIn` function:

```typescript
async function handleSignIn() {
  const trimmedUsername = username.trim();
  const trimmedPassword = password.trim();

  if (!trimmedUsername || !trimmedPassword) {
    setError(t("auth.usernameRequired"));
    return;
  }

  const validationError = validateUsername(trimmedUsername);
  if (validationError) {
    setError(validationError);
    return;
  }

  setError(null);
  setLoading(true);

  try {
    // Try sign-in first (existing user)
    await signIn("password", {
      email: trimmedUsername,
      password: trimmedPassword,
      flow: "signIn",
    });
    // On success, useConvexAuth().isAuthenticated flips true
    // SplashScreen or nav guard will route to Home
  } catch {
    // Sign-in failed — try sign-up (new user)
    try {
      await signIn("password", {
        email: trimmedUsername,
        password: trimmedPassword,
        flow: "signUp",
      });
      // Auto-created account, now authenticated
    } catch (signUpErr: unknown) {
      const msg =
        signUpErr instanceof Error
          ? signUpErr.message
          : t("auth.invalidCredentials");
      setError(msg);
    }
  } finally {
    setLoading(false);
  }
}
```

- [ ] **Step 6: Verify typecheck**

```bash
cd mobile && npx tsc --noEmit
```

Expect: only the 2 pre-existing VoiceProvider errors (lines 125, 129). No new errors.

- [ ] **Step 7: Commit**

```bash
git add mobile/src/screens/AuthScreen.tsx
git commit -m "feat: wire AuthScreen to Convex password auth (auto sign-in/sign-up)"
```

---

## Summary

| Task | Description | Depends On |
|------|-------------|------------|
| 1 | Install @convex-dev/auth | — |
| 2 | Add auth i18n keys | — |
| 3 | Wire AuthScreen to real auth | Tasks 1, 2 |

Tasks 1 and 2 are independent. Task 3 depends on both.
