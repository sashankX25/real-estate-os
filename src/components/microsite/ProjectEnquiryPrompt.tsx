import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import { MOTION_EASE } from '@/lib/motion';
import { PRIVACY_NOTICE_VERSION } from '@/lib/privacy/consent';
import {
  isEnquiryPromptSuppressed,
  markEnquiryPromptDismissed,
  markEnquiryPromptShown,
  markProjectEnquirySubmitted,
} from '@/lib/privacy/enquiryPromptStorage';
import type { ProjectEnquiryPromptConfig } from '@/types';

export interface ProjectEnquiryPromptProps {
  readonly projectId: string;
  readonly projectSlug: string;
  readonly projectName: string;
  readonly config?: ProjectEnquiryPromptConfig;
  readonly privacyNoticeVersion?: string;
  /** Must remain true ONLY on public, fully loaded non-preview microsites. */
  readonly active: boolean;
}

const DEFAULT_CONFIG: ProjectEnquiryPromptConfig = {
  enabled: true,
  delaySeconds: 8,
  eyebrow: 'INTERESTED IN THIS RESIDENCE?',
  headline: "Let's explore what feels right for you.",
  description: 'Leave your details and our team will help you discover more about this project.',
  ctaLabel: 'Request a Call Back',
  dismissLabel: 'Maybe Later',
};

const PHONE_REGEX = /^[+\d][\d\s-]{8,18}\d$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Intelligent non-blocking 8-second delayed project enquiry prompt.
 *
 * - Counts ONLY active visible dwell time on the public project microsite.
 * - Pauses timer immediately when the browser tab becomes hidden.
 * - Displays at most once per project per session; 7-day suppression on dismiss;
 *   30-day suppression on successful submission (here or on the main #enquire form).
 * - Never renders a full-screen blocking dim overlay on desktop or mobile.
 */
export function ProjectEnquiryPrompt({
  projectId,
  projectSlug,
  projectName,
  config,
  privacyNoticeVersion = PRIVACY_NOTICE_VERSION,
  active,
}: ProjectEnquiryPromptProps) {
  const reducedMotion = useReducedMotion();
  const cfg: ProjectEnquiryPromptConfig = {
    enabled: config?.enabled ?? DEFAULT_CONFIG.enabled,
    delaySeconds: Math.min(30, Math.max(5, Math.round(config?.delaySeconds ?? DEFAULT_CONFIG.delaySeconds))),
    eyebrow: config?.eyebrow?.trim() || DEFAULT_CONFIG.eyebrow,
    headline: config?.headline?.trim() || DEFAULT_CONFIG.headline,
    description: config?.description?.trim() || DEFAULT_CONFIG.description,
    ctaLabel: config?.ctaLabel?.trim() || DEFAULT_CONFIG.ctaLabel,
    dismissLabel: config?.dismissLabel?.trim() || DEFAULT_CONFIG.dismissLabel,
  };

  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot spam trap
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const accumulatedMsRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const shownForSlugRef = useRef<string | null>(null);

  // Reset elapsed counter when navigating to a different project slug.
  useEffect(() => {
    accumulatedMsRef.current = 0;
    lastTickRef.current = null;
    setOpen(false);
    setSubmittedRef(null);
    setError(null);
  }, [projectSlug]);

  // Active visible dwell timer — strictly pauses while document is hidden.
  useEffect(() => {
    if (!active || !cfg.enabled) return;
    if (shownForSlugRef.current === projectSlug || isEnquiryPromptSuppressed(projectSlug)) return;

    const targetMs = cfg.delaySeconds * 1000;
    let intervalId: number | null = null;

    const tick = () => {
      if (document.visibilityState !== 'visible') {
        lastTickRef.current = null;
        return;
      }
      if (isEnquiryPromptSuppressed(projectSlug)) {
        if (intervalId !== null) window.clearInterval(intervalId);
        return;
      }
      const now = Date.now();
      if (lastTickRef.current !== null) {
        accumulatedMsRef.current += now - lastTickRef.current;
      }
      lastTickRef.current = now;

      if (accumulatedMsRef.current >= targetMs) {
        shownForSlugRef.current = projectSlug;
        markEnquiryPromptShown(projectSlug);
        setOpen(true);
        if (intervalId !== null) window.clearInterval(intervalId);
      }
    };

    const onVisibilityChange = () => {
      lastTickRef.current = document.visibilityState === 'visible' ? Date.now() : null;
    };

    lastTickRef.current = document.visibilityState === 'visible' ? Date.now() : null;
    document.addEventListener('visibilitychange', onVisibilityChange);
    intervalId = window.setInterval(tick, 250);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [active, cfg.enabled, cfg.delaySeconds, projectSlug]);

  const handleDismiss = () => {
    markEnquiryPromptDismissed(projectSlug);
    setOpen(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      setError('Enter a valid mobile number (10–15 digits).');
      return;
    }
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const res = await PublicCmsApi.submitEnquiry({
      projectId,
      projectSlug,
      projectName,
      fullName: cleanName,
      phone: cleanPhone,
      email: cleanEmail || undefined,
      message: message.trim() || undefined,
      consentAccepted: true, // Purpose-specific submission notice displayed alongside submit CTA
      marketingOptIn,
      consentNoticeVersion: privacyNoticeVersion,
      sourcePage: typeof window !== 'undefined' ? window.location.pathname : `/projects/${projectSlug}`,
      source: 'microsite-enquiry',
      website,
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    markProjectEnquirySubmitted(projectSlug);
    setSubmittedRef(res.enquiry.referenceId);
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.aside
          role="dialog"
          aria-modal="false"
          aria-label={`Enquire about ${projectName}`}
          data-testid="project-enquiry-prompt"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: reducedMotion ? 0.15 : 0.42, ease: MOTION_EASE.editorial }}
          className="fixed inset-x-0 bottom-0 z-40 max-h-[82svh] overflow-y-auto border-t border-[#7B5822]/45 bg-[#FAF8F4] text-[#1A1C1A] shadow-[0_-18px_48px_-18px_rgba(21,37,31,0.28)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-h-[calc(100svh-3rem)] sm:w-[400px] sm:rounded-sm sm:border sm:shadow-[0_24px_64px_-20px_rgba(21,37,31,0.34)]"
        >
          {/* Top bronze hairline */}
          <span
            aria-hidden="true"
            className="block h-[2px] w-full bg-gradient-to-r from-[#7B5822] via-[#7B5822]/50 to-transparent"
          />

          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#7B5822]">
                  {cfg.eyebrow}
                </p>
                <h2 className="mt-1.5 font-display text-[1.6rem] font-medium leading-[1.12] tracking-[-0.015em] text-[#1A1C1A]">
                  {cfg.headline}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Close enquiry prompt"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[#DDD7CB] text-[#4B534D] transition-colors hover:border-[#1A3128] hover:text-[#1A3128]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {submittedRef ? (
              <div className="mt-4 space-y-3 rounded-sm border border-[#1F553E]/30 bg-[#E6F0EB] p-4 text-[#163C2B]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold">Thank you — enquiry received.</p>
                    <p className="mt-1 text-xs leading-relaxed">
                      Our team will reach out regarding <strong>{projectName}</strong>. Reference:{' '}
                      <span className="font-mono font-semibold">{submittedRef}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-1 cursor-pointer font-mono text-[10px] font-semibold uppercase tracking-[0.14em] underline underline-offset-4"
                >
                  Continue exploring
                </button>
              </div>
            ) : (
              <>
                <p className="mt-2 text-xs leading-relaxed text-[#3E4640]">{cfg.description}</p>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#535B54]">
                  Project: <span className="font-semibold text-[#1A3128]">{projectName}</span>
                </p>

                <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
                  {/* Honeypot field — hidden from humans & screen readers */}
                  <div aria-hidden="true" className="hidden">
                    <label htmlFor={`prompt-website-${projectSlug}`}>Website</label>
                    <input
                      id={`prompt-website-${projectSlug}`}
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`prompt-name-${projectSlug}`}
                      className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#535B54]"
                    >
                      Full Name *
                    </label>
                    <input
                      id={`prompt-name-${projectSlug}`}
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1 block w-full rounded-sm border border-[#B2A896] bg-white px-3 py-2 text-sm text-[#1A1C1A] placeholder:text-[#7A817B] focus:border-[#1A3128] focus:outline-none focus:ring-2 focus:ring-[#7B5822]/25"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`prompt-phone-${projectSlug}`}
                        className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#535B54]"
                      >
                        Mobile Number *
                      </label>
                      <input
                        id={`prompt-phone-${projectSlug}`}
                        type="tel"
                        required
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="mt-1 block w-full rounded-sm border border-[#B2A896] bg-white px-3 py-2 text-sm text-[#1A1C1A] placeholder:text-[#7A817B] focus:border-[#1A3128] focus:outline-none focus:ring-2 focus:ring-[#7B5822]/25"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`prompt-email-${projectSlug}`}
                        className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#535B54]"
                      >
                        Email (Optional)
                      </label>
                      <input
                        id={`prompt-email-${projectSlug}`}
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1 block w-full rounded-sm border border-[#B2A896] bg-white px-3 py-2 text-sm text-[#1A1C1A] placeholder:text-[#7A817B] focus:border-[#1A3128] focus:outline-none focus:ring-2 focus:ring-[#7B5822]/25"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`prompt-msg-${projectSlug}`}
                      className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#535B54]"
                    >
                      Message (Optional)
                    </label>
                    <textarea
                      id={`prompt-msg-${projectSlug}`}
                      rows={2}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Preferred call time or question"
                      className="mt-1 block w-full rounded-sm border border-[#B2A896] bg-white px-3 py-2 text-sm text-[#1A1C1A] placeholder:text-[#7A817B] focus:border-[#1A3128] focus:outline-none focus:ring-2 focus:ring-[#7B5822]/25"
                    />
                  </div>

                  {/* Separate optional marketing permission — unchecked by default */}
                  <label className="flex cursor-pointer items-start gap-2 pt-0.5 text-[11px] leading-snug text-[#3E4640]">
                    <input
                      type="checkbox"
                      checked={marketingOptIn}
                      onChange={(e) => setMarketingOptIn(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#1A3128]"
                    />
                    <span>
                      Optional: Send me updates about other Meraki projects or campaigns.
                    </span>
                  </label>

                  {error ? (
                    <p role="alert" className="text-xs font-medium text-[#853129]">
                      {error}
                    </p>
                  ) : null}

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-sm bg-[#1A3128] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F4] transition-colors hover:bg-[#244337] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      <span>{submitting ? 'Sending…' : cfg.ctaLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDismiss}
                      className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[#DDD7CB] px-3.5 text-xs font-medium text-[#3E4640] transition-colors hover:border-[#1A3128] hover:text-[#1A3128]"
                    >
                      {cfg.dismissLabel}
                    </button>
                  </div>

                  <p className="text-[10.5px] leading-relaxed text-[#535B54]">
                    By submitting, your details will be used solely to respond to your enquiry
                    about {projectName}. Read our{' '}
                    <Link
                      to={ROUTES.privacy}
                      className="underline decoration-[#7B5822]/60 underline-offset-2 hover:text-[#1A3128]"
                    >
                      Privacy Notice
                    </Link>
                    .
                  </p>
                </form>
              </>
            )}
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
