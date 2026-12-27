import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  passwordInputType,
  passwordToggleLabel,
} from "../lib/password-visibility";

const root = path.join(__dirname, "..");

function read(rel: string) {
  return readFileSync(path.join(root, rel), "utf8");
}

describe("password visibility helpers", () => {
  it("keeps the field masked until the user asks to show it", () => {
    assert.equal(passwordInputType(false), "password");
    assert.equal(passwordInputType(true), "text");
  });

  it("labels the toggle for the next action", () => {
    assert.equal(passwordToggleLabel(false), "Show password");
    assert.equal(passwordToggleLabel(true), "Hide password");
  });
});

describe("auth password field UI", () => {
  it("uses a reusable Workshop Dark password input on Sign In and Create Account", () => {
    const authForm = read("components/AuthForm.tsx");
    const passwordInput = read("components/PasswordInput.tsx");

    assert.match(authForm, /PasswordInput/);
    assert.match(authForm, /id="auth-password"/);
    assert.match(
      authForm,
      /autoComplete=\{mode === "signup" \? "new-password" : "current-password"\}/,
    );
    assert.equal(authForm.includes('type="password"'), false);
    assert.equal(authForm.includes("confirm"), false);

    assert.match(passwordInput, /type="button"/);
    assert.match(passwordInput, /aria-label=\{passwordToggleLabel\(visible\)\}/);
    assert.match(passwordInput, /aria-pressed=\{visible\}/);
    assert.match(passwordInput, /pr-12/);
    assert.match(passwordInput, /min-h-11/);
    assert.match(passwordInput, /min-w-11/);
    assert.match(passwordInput, /autoComplete=\{autoComplete\}/);
    assert.match(passwordInput, /<svg/);
    assert.match(passwordInput, /EyeOffIcon/);
    assert.match(passwordInput, /EyeIcon/);
  });

  it("leaves auth routes, sessions, and password hashing untouched", () => {
    const signin = read("app/api/auth/signin/route.ts");
    const signup = read("app/api/auth/signup/route.ts");
    const session = read("lib/session.ts");
    const password = read("lib/password.ts");

    assert.match(signin, /verifyPassword/);
    assert.match(signup, /hashPassword/);
    assert.match(session, /createSessionToken/);
    assert.match(password, /scrypt/);
    assert.equal(signin.includes("PasswordInput"), false);
    assert.equal(signup.includes("PasswordInput"), false);
  });
});
