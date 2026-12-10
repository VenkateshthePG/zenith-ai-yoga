
import React, { useState } from 'react';

import {
  Navigate,
  useLocation,
  useNavigate
} from 'react-router-dom';

import {
  Activity,
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
  Camera,
  BarChart3,
  LoaderCircle
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';

/* ==========================================
   LOGIN PAGE — ZENITH STYLE C
========================================== */

export default function Login() {
  const {
    user,
    loading,
    login,
    signup,
    resetPassword,
    authError,
    isFirebaseConfigured,
    clearAuthError
  } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formValidationMsg, setFormValidationMsg] =
    useState('');

  const [successMsg, setSuccessMsg] = useState('');

  const from =
    location.state?.from?.pathname || '/dashboard';

  if (!loading && user) {
    return <Navigate to={from} replace />;
  }

  const validateEmail = (value) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      value.trim()
    );
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setFormValidationMsg('');
    setSuccessMsg('');
    setShowPassword(false);
    clearAuthError();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setFormValidationMsg('');
    setSuccessMsg('');
    clearAuthError();

    if (!validateEmail(email)) {
      setFormValidationMsg(
        'Please enter a valid email address.'
      );
      return;
    }

    if (mode === 'signup' && !name.trim()) {
      setFormValidationMsg(
        'Please enter your full name.'
      );
      return;
    }

    if (mode !== 'forgot' && !password) {
      setFormValidationMsg(
        'Please enter your password.'
      );
      return;
    }

    if (
      mode === 'signup' &&
      password.length < 6
    ) {
      setFormValidationMsg(
        'Password must be at least 6 characters.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        navigate(from, { replace: true });
      } else if (mode === 'signup') {
        await signup(name, email, password);
        navigate(from, { replace: true });
      } else {
        await resetPassword(email);
        setSuccessMsg(
          'If this email is registered and can receive mail, follow the password reset instructions sent to it.'
        );
      }
    } catch (error) {
      // Firebase errors are displayed via authError.
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'h-11 w-full rounded-lg border border-[#DCE3EC] ' +
    'bg-white pl-10 pr-11 text-sm text-[#243247] ' +
    'placeholder:text-[#A2ADBB] outline-none ' +
    'transition-colors focus:border-[#416B9C] ' +
    'focus:ring-2 focus:ring-[#416B9C]/10 ' +
    'disabled:cursor-not-allowed disabled:opacity-60';

  const labelClass =
    'block text-xs font-semibold text-[#34445A]';

  const pageTitle =
    mode === 'login'
      ? 'Welcome back'
      : mode === 'signup'
        ? 'Create your account'
        : 'Reset your password';

  const pageDescription =
    mode === 'login'
      ? 'Sign in to continue your yoga practice.'
      : mode === 'signup'
        ? 'Create your workspace and start practicing.'
        : 'Enter your registered email address to request a password reset link.';

  return (
    <div className="min-h-screen bg-[#F5F7FA] font-sans text-[#243247]">

      <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[1fr_1fr]">

        {/* ==================================
            LEFT SIDE — BRAND PANEL
        ================================== */}

        <aside className="hidden flex-col justify-between border-r border-[#E3E8EF] bg-[#EEF2F7] px-10 py-10 lg:flex xl:px-16 xl:py-14">

          {/* BRAND */}
          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#243B60] text-white">
              <Activity size={23} strokeWidth={2} />
            </div>

            <div>
              <p className="text-lg font-bold tracking-tight text-[#17263E]">
                Zenith AI Yoga
              </p>

              <p className="text-[11px] font-medium tracking-wide text-[#758296]">
                YOUR PERSONAL YOGA WORKSPACE
              </p>
            </div>

          </div>

          {/* INTRO */}
          <div className="max-w-lg py-14">

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#D6E1ED] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#416B9C]">
              <CheckCircle2 size={14} />
              Practice with better awareness
            </div>

            <h1 className="max-w-md text-4xl font-bold leading-[1.15] tracking-tight text-[#17263E] xl:text-5xl">
              Make every practice
              <span className="block text-[#416B9C]">
                more intentional.
              </span>
            </h1>

            <p className="mt-6 max-w-md text-sm leading-7 text-[#64748B]">
              A focused space to explore yoga postures,
              receive real-time alignment feedback, and
              understand your progress over time.
            </p>

            {/* FEATURES */}
            <div className="mt-10 space-y-4">

              <div className="flex items-start gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DCE5EF] bg-white text-[#416B9C]">
                  <Camera size={18} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#243B60]">
                    Real-time posture feedback
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-[#758296]">
                    Understand your pose alignment while you practice.
                  </p>
                </div>

              </div>

              <div className="flex items-start gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DCE5EF] bg-white text-[#416B9C]">
                  <BookOpen size={18} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#243B60]">
                    Guided pose library
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-[#758296]">
                    Explore yoga poses and learn alignment fundamentals.
                  </p>
                </div>

              </div>

              <div className="flex items-start gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DCE5EF] bg-white text-[#416B9C]">
                  <BarChart3 size={18} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#243B60]">
                    Personal practice insights
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-[#758296]">
                    Review saved sessions and follow your progress.
                  </p>
                </div>

              </div>

            </div>

          </div>

          {/* LEFT FOOTER */}
          <p className="text-xs text-[#8995A5]">
            Zenith AI Yoga · Personal practice, thoughtfully designed.
          </p>

        </aside>

        {/* ==================================
            RIGHT SIDE — AUTH FORM
        ================================== */}

        <main className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-14">

          {/* MOBILE BRAND */}
          <div className="mb-10 flex items-center gap-2.5 lg:hidden">

            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#243B60] text-white">
              <Activity size={19} />
            </div>

            <span className="text-base font-bold tracking-tight text-[#17263E]">
              Zenith AI Yoga
            </span>

          </div>

          {/* FORM CONTAINER */}
          <div className="flex flex-1 items-center justify-center">

            <div className="w-full max-w-[420px]">

              {/* HEADING */}
              <div className="mb-7">

                {mode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-[#416B9C] hover:text-[#243B60]"
                  >
                    <ArrowLeft size={15} />
                    Back to sign in
                  </button>
                )}

                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#416B9C]">
                  {mode === 'login'
                    ? 'ACCOUNT ACCESS'
                    : mode === 'signup'
                      ? 'GET STARTED'
                      : 'ACCOUNT RECOVERY'}
                </p>

                <h2 className="text-3xl font-bold tracking-tight text-[#17263E]">
                  {pageTitle}
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-[#758296]">
                  {pageDescription}
                </p>

              </div>

              {/* FIREBASE CONFIG NOTICE */}
              {!isFirebaseConfigured && (
                <div className="mb-5 flex items-start gap-3 rounded-lg border border-[#EADFCB] bg-[#FFFAF1] p-4">

                  <AlertCircle
                    size={17}
                    className="mt-0.5 shrink-0 text-[#B77930]"
                  />

                  <div>
                    <p className="text-xs font-bold text-[#946322]">
                      Firebase configuration required
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-[#806B4B]">
                      Add your Firebase credentials to the
                      project's <code>.env</code> file to
                      enable authentication.
                    </p>
                  </div>

                </div>
              )}

              {/* AUTH FORM CARD */}
              <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-7">

                <form
                  onSubmit={handleSubmit}
                  className="space-y-5"
                >

                  {/* ERROR MESSAGE */}
                  {(formValidationMsg || authError) && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-[#F0D5D8] bg-[#FFF6F6] p-3.5"
                    >
                      <AlertCircle
                        size={16}
                        className="mt-0.5 shrink-0 text-[#C44F55]"
                      />

                      <p className="text-xs leading-relaxed text-[#A53E46]">
                        {formValidationMsg || authError}
                      </p>
                    </div>
                  )}

                  {/* SUCCESS MESSAGE */}
                  {successMsg && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-lg border border-[#CFE4D8] bg-[#F3FAF6] p-3.5"
                    >
                      <CheckCircle2
                        size={16}
                        className="mt-0.5 shrink-0 text-[#28866D]"
                      />

                      <p className="text-xs leading-relaxed text-[#28725E]">
                        {successMsg}
                      </p>
                    </div>
                  )}

                  {/* NAME */}
                  {mode === 'signup' && (
                    <div className="space-y-2">

                      <label
                        htmlFor="auth-name"
                        className={labelClass}
                      >
                        Full name
                      </label>

                      <div className="relative">

                        <UserRound
                          size={17}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8995A5]"
                        />

                        <input
                          id="auth-name"
                          type="text"
                          autoComplete="name"
                          disabled={isSubmitting}
                          placeholder="Enter your full name"
                          value={name}
                          onChange={(event) =>
                            setName(event.target.value)
                          }
                          className={inputClass}
                        />

                      </div>

                    </div>
                  )}

                  {/* EMAIL */}
                  <div className="space-y-2">

                    <label
                      htmlFor="auth-email"
                      className={labelClass}
                    >
                      Email address
                    </label>

                    <div className="relative">

                      <Mail
                        size={17}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8995A5]"
                      />

                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        disabled={isSubmitting}
                        placeholder="you@example.com"
                        value={email}
                        onChange={(event) =>
                          setEmail(event.target.value)
                        }
                        className={inputClass}
                      />

                    </div>

                  </div>

                  {/* PASSWORD */}
                  {mode !== 'forgot' && (
                    <div className="space-y-2">

                      <div className="flex items-center justify-between gap-2">

                        <label
                          htmlFor="auth-password"
                          className={labelClass}
                        >
                          Password
                        </label>

                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() =>
                              switchMode('forgot')
                            }
                            className="text-xs font-semibold text-[#416B9C] hover:text-[#243B60]"
                          >
                            Forgot password?
                          </button>
                        )}

                      </div>

                      <div className="relative">

                        <LockKeyhole
                          size={17}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8995A5]"
                        />

                        <input
                          id="auth-password"
                          type={
                            showPassword
                              ? 'text'
                              : 'password'
                          }
                          autoComplete={
                            mode === 'signup'
                              ? 'new-password'
                              : 'current-password'
                          }
                          disabled={isSubmitting}
                          placeholder="Enter your password"
                          value={password}
                          onChange={(event) =>
                            setPassword(event.target.value)
                          }
                          className={inputClass}
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword(prev => !prev)
                          }
                          aria-label={
                            showPassword
                              ? 'Hide password'
                              : 'Show password'
                          }
                          aria-pressed={showPassword}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8995A5] hover:text-[#416B9C]"
                        >
                          {showPassword ? (
                            <EyeOff size={17} />
                          ) : (
                            <Eye size={17} />
                          )}
                        </button>

                      </div>

                      {mode === 'signup' && (
                        <p className="text-[11px] text-[#8995A5]">
                          Use at least 6 characters.
                        </p>
                      )}

                    </div>
                  )}

                  {/* SUBMIT */}
                  <button
                    type="submit"
                    disabled={
                      isSubmitting ||
                      !isFirebaseConfigured
                    }
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#243B60] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#17263E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#416B9C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#A8B3C1]"
                  >
                    {isSubmitting ? (
                      <>
                        <LoaderCircle
                          size={17}
                          className="animate-spin"
                        />
                        Please wait...
                      </>
                    ) : (
                      <>
                        {mode === 'login'
                          ? 'Sign in'
                          : mode === 'signup'
                            ? 'Create account'
                            : 'Send reset link'}

                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  {/* MODE SWITCH */}
                  <div className="border-t border-[#E8ECF2] pt-5 text-center">

                    {mode === 'login' ? (
                      <p className="text-xs text-[#758296]">
                        New to Zenith?{' '}

                        <button
                          type="button"
                          onClick={() =>
                            switchMode('signup')
                          }
                          className="font-bold text-[#416B9C] hover:text-[#243B60]"
                        >
                          Create an account
                        </button>
                      </p>
                    ) : (
                      <p className="text-xs text-[#758296]">
                        Already have an account?{' '}

                        <button
                          type="button"
                          onClick={() =>
                            switchMode('login')
                          }
                          className="font-bold text-[#416B9C] hover:text-[#243B60]"
                        >
                          Sign in
                        </button>
                      </p>
                    )}

                  </div>

                </form>

              </div>

              {/* SECURITY NOTE */}
              <div className="mt-5 flex items-start gap-2.5 px-1">

                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-[#71849C]"
                />

                <p className="text-[11px] leading-relaxed text-[#8995A5]">
                  Authentication is handled by Firebase.
                  Your yoga session records are associated
                  with your signed-in account.
                </p>

              </div>

            </div>

          </div>

          {/* MOBILE / RIGHT FOOTER */}
          <p className="mt-8 text-center text-[11px] text-[#A2ADBB]">
            Zenith AI Yoga · Your practice, your progress.
          </p>

        </main>

      </div>

    </div>
  );
}
