import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import {
  ACTUAL_COOKIE_INVENTORY,
  CONSENT_VERSION,
  hasOptionalTrackersConfigured,
  initConsentModeDefaults,
  readStoredConsent,
  saveStoredConsent,
} from '@/lib/privacy/consent';

/**
 * First-party Consent Management banner & permanent Cookie Settings modal.
 *
 * - Banner appears on first visit ONLY when optional tracking technologies are configured.
 * - Accept All, Reject Non-essential, and Manage Preferences carry equal visual weight.
 * - Always-accessible via footer "Cookie Settings" button (`openCookieSettingsModal()`).
 * - Never blocks underlying page usability or enquiry form submission.
 */
export function ConsentManager() {
  const reducedMotion = useReducedMotion();
  const [bannerOpen, setBannerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hasOptional, setHasOptional] = useState(false);
  const [prefPreferences, setPrefPreferences] = useState(true);
  const [prefAnalytics, setPrefAnalytics] = useState(false);
  const [prefMarketing, setPrefMarketing] = useState(false);

  useEffect(() => {
    const optionalPresent = hasOptionalTrackersConfigured();
    setHasOptional(optionalPresent);
    initConsentModeDefaults();

    const stored = readStoredConsent();
    if (stored) {
      setPrefPreferences(stored.preferences);
      setPrefAnalytics(stored.analytics);
      setPrefMarketing(stored.marketing);
    } else if (optionalPresent) {
      setBannerOpen(true);
    }

    const onOpenSettings = () => {
      const current = readStoredConsent();
      if (current) {
        setPrefPreferences(current.preferences);
        setPrefAnalytics(current.analytics);
        setPrefMarketing(current.marketing);
      }
      setSettingsOpen(true);
    };
    window.addEventListener('meraki:open-cookie-settings', onOpenSettings);
    return () => window.removeEventListener('meraki:open-cookie-settings', onOpenSettings);
  }, []);

  const handleAcceptAll = () => {
    saveStoredConsent({ preferences: true, analytics: true, marketing: true });
    setPrefPreferences(true);
    setPrefAnalytics(true);
    setPrefMarketing(true);
    setBannerOpen(false);
    setSettingsOpen(false);
  };

  const handleRejectNonEssential = () => {
    saveStoredConsent({ preferences: false, analytics: false, marketing: false });
    setPrefPreferences(false);
    setPrefAnalytics(false);
    setPrefMarketing(false);
    setBannerOpen(false);
    setSettingsOpen(false);
  };

  const handleSaveCustom = () => {
    saveStoredConsent({
      preferences: prefPreferences,
      analytics: hasOptional ? prefAnalytics : false,
      marketing: hasOptional ? prefMarketing : false,
    });
    setBannerOpen(false);
    setSettingsOpen(false);
  };

  return (
    <>
      {/* Non-blocking first-visit banner (rendered ONLY when optional trackers are configured) */}
      <AnimatePresence>
        {bannerOpen ? (
          <motion.div
            role="region"
            aria-label="Cookie and privacy choices"
            data-testid="cookie-consent-banner"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.3, ease: MOTION_EASE.editorial }}
            className="fixed inset-x-0 bottom-0 z-50 border-t border-[#7B5822]/40 bg-[#FAF8F4] text-[#1A1C1A] shadow-[0_-16px_42px_-18px_rgba(21,37,31,0.28)]"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#7B5822]">
                  Cookie &amp; Privacy Preferences
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#3E4640] sm:text-[13px]">
                  We use essential storage for website security and optional cookies only with your
                  permission. Read our{' '}
                  <Link
                    to={ROUTES.cookies}
                    className="underline decoration-[#7B5822]/60 underline-offset-2 hover:text-[#1A3128]"
                  >
                    Cookie Policy
                  </Link>{' '}
                  and{' '}
                  <Link
                    to={ROUTES.privacy}
                    className="underline decoration-[#7B5822]/60 underline-offset-2 hover:text-[#1A3128]"
                  >
                    Privacy Notice
                  </Link>
                  .
                </p>
              </div>

              {/* Three equally accessible, evenly weighted actions */}
              <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <button
                  type="button"
                  onClick={handleRejectNonEssential}
                  className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-sm border border-[#1A3128] bg-white px-4 text-xs font-semibold text-[#1A3128] transition-colors hover:bg-[#F2EFE8] sm:flex-none"
                >
                  Reject Non-essential
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-sm border border-[#1A3128] bg-white px-4 text-xs font-semibold text-[#1A3128] transition-colors hover:bg-[#F2EFE8] sm:flex-none"
                >
                  Manage Preferences
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-sm border border-[#1A3128] bg-[#1A3128] px-4 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#244337] sm:flex-none"
                >
                  Accept All
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Preference Management Modal */}
      <AnimatePresence>
        {settingsOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Cookie Settings"
            data-testid="cookie-settings-modal"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
            onClick={() => setSettingsOpen(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F1B16]/72 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[86svh] w-full max-w-2xl overflow-y-auto rounded-sm border border-[#DDD7CB] bg-[#FAF8F4] text-[#1A1C1A] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#DDD7CB] p-6">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#7B5822]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Privacy &amp; Storage · {CONSENT_VERSION}</span>
                  </p>
                  <h2 className="mt-1.5 font-display text-3xl font-medium text-[#1A1C1A]">
                    Cookie Settings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Close cookie settings"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[#DDD7CB] text-[#4B534D] hover:border-[#1A3128] hover:text-[#1A3128]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                {!hasOptional ? (
                  <p className="rounded-sm border border-[#1F553E]/30 bg-[#E6F0EB] p-3.5 text-xs leading-relaxed text-[#163C2B]">
                    This website currently uses <strong>no third-party analytics or advertising cookies</strong>.
                    Only strictly necessary security/session storage and first-party interface preferences are active.
                  </p>
                ) : null}

                {/* Strictly Necessary */}
                <div className="rounded-sm border border-[#DDD7CB] bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-[#1A1C1A]">Strictly Necessary</h3>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#1F553E]">
                      Always Active
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#535B54]">
                    Required for security, authentication (Admin only), consent preference storage, and core page rendering.
                  </p>
                </div>

                {/* Preferences */}
                <label className="flex cursor-pointer items-start justify-between gap-4 rounded-sm border border-[#DDD7CB] bg-white p-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1A1C1A]">Interface Preferences</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#535B54]">
                      Remembers dismissal timers for optional project enquiry cards and popups without storing personal data.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefPreferences}
                    onChange={(e) => setPrefPreferences(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#1A3128]"
                  />
                </label>

                {hasOptional ? (
                  <>
                    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-sm border border-[#DDD7CB] bg-white p-4">
                      <div>
                        <h3 className="text-sm font-semibold text-[#1A1C1A]">
                          Analytics &amp; Performance
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#535B54]">
                          Helps us understand aggregate page visits via configured Google Analytics tags. Never loaded before consent.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={prefAnalytics}
                        onChange={(e) => setPrefAnalytics(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#1A3128]"
                      />
                    </label>

                    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-sm border border-[#DDD7CB] bg-white p-4">
                      <div>
                        <h3 className="text-sm font-semibold text-[#1A1C1A]">
                          Marketing &amp; Advertising
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#535B54]">
                          Controls optional advertising measurement signals (`ad_storage`, `ad_user_data`, `ad_personalization`).
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={prefMarketing}
                        onChange={(e) => setPrefMarketing(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#1A3128]"
                      />
                    </label>
                  </>
                ) : null}

                {/* Verified Actual Storage Inventory */}
                <div className="pt-2">
                  <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#535B54]">
                    Active First-Party Storage &amp; Resources
                  </h3>
                  <div className="mt-2 divide-y divide-[#E6DFD1] rounded-sm border border-[#DDD7CB] bg-white text-xs">
                    {ACTUAL_COOKIE_INVENTORY.map((item) => (
                      <div key={item.name} className="space-y-1 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#1A1C1A]">
                            {item.name}
                          </span>
                          <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#7B5822]">
                            {item.category} · {item.type}
                          </span>
                        </div>
                        <p className="text-[11.5px] leading-relaxed text-[#535B54]">{item.purpose}</p>
                        <p className="font-mono text-[10px] text-[#6B726D]">
                          {item.provider} · Duration: {item.duration}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#DDD7CB] bg-[#F2EFE8] px-6 py-4">
                <button
                  type="button"
                  onClick={handleRejectNonEssential}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-sm border border-[#1A3128] bg-white px-4 text-xs font-semibold text-[#1A3128] hover:bg-[#FAF8F4]"
                >
                  Reject Non-essential
                </button>
                <button
                  type="button"
                  onClick={handleSaveCustom}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-sm border border-[#1A3128] bg-[#1A3128] px-5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#244337]"
                >
                  Save Preferences
                </button>
                {hasOptional ? (
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-sm border border-[#1A3128] bg-[#1A3128] px-4 text-xs font-semibold text-[#FAF8F4] hover:bg-[#244337]"
                  >
                    Accept All
                  </button>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
