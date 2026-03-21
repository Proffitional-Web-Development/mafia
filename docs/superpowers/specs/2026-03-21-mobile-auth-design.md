# Mobile Auth Integration — Design Spec

**Date:** 2026-03-21
**Branch:** feature/mobile-app

## Overview

Wire the mobile AuthScreen to Convex's `@convex-dev/auth` password provider. Auto-try sign-in, fall back to sign-up (matching web app behavior). On success, route to Home.

## Dependencies

- Add `@convex-dev/auth` to `mobile/package.json`

## Auth Flow

1. User enters username + password on AuthScreen
2. Call `signIn("password", { email: username, password, flow: "signIn" })`
3. On error → retry with `flow: "signUp"` (auto-create account)
4. On success → `useConvexAuth().isAuthenticated` becomes true
5. SplashScreen detects `isAuthenticated` and routes to Home
6. Loading spinner during auth call, error message on final failure

## Username Validation

Match backend rules (from `web/convex/auth.ts`):
- 3-24 characters
- Alphanumeric + underscores only (`/^[a-zA-Z0-9_]+$/`)
- Client-side validation before calling signIn

## Files

- **Modify:** `mobile/package.json` — add `@convex-dev/auth` dependency
- **Modify:** `mobile/src/screens/AuthScreen.tsx` — replace TODO with real `signIn()` calls using `useAuthActions()` from `@convex-dev/auth/react`
- **Verify:** `mobile/src/screens/SplashScreen.tsx` — ensure it checks `useConvexAuth().isAuthenticated` and routes accordingly (likely already does this)

## Localization

Existing i18n keys cover most strings (`auth.title`, `auth.subtitle`, `auth.signIn`, `auth.username`, `auth.password`, `auth.usernameRequired`).

New keys to add:
- `auth.invalidCredentials` — "Invalid username or password." / "اسم المستخدم أو كلمة المرور غير صحيحة."
- `auth.signUpSuccess` — "Account created!" / "تم إنشاء الحساب!"
- `auth.usernameRules` — "3-24 characters, letters, numbers, underscores" / "٣-٢٤ حرفاً، أحرف وأرقام وشرطات سفلية"

## Error Handling

- Network error → show `t("common.networkError")`
- Invalid credentials (signIn fails, signUp also fails) → show `t("auth.invalidCredentials")`
- Username validation failure → show `t("auth.usernameRules")`
