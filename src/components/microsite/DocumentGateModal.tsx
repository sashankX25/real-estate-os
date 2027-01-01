import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Download, FileText, Lock, ShieldCheck, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import { MediaLibraryRepository, SIMULATED_DEMO_OTP_CODE } from '@/lib/cms';
import type { ProjectDocument } from '@/types';

export interface DocumentGateModalProps {
  readonly open: boolean;
  readonly document: ProjectDocument | null;
  readonly projectId: string;
  readonly projectName: string;
  readonly onClose: () => void;
  readonly onCompleted?: (doc: ProjectDocument) => void;
}

const PHONE_REGEX = /^[+\d][\d\s-]{8,18}\d$/;

/**
 * Triggers a safe browser download for a project document:
 * - Prefers server-issued signed URL (or public URL strictly for free docs).
 * - Falls back to local IndexedDB blob only when testing unsaved local media in dev.
 * - Never fabricates fake placeholder text receipts; returns false if no real file is available.
 */
export async function triggerDocumentDownload(
  doc: ProjectDocument,
  _projectName: string,
  signedUrl?: string | null,
): Promise<boolean> {
  if (signedUrl) {
    const a = window.document.createElement('a');
    a.href = signedUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.download = doc.fileName || `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    a.click();
    return true;
  }

  if (import.meta.env.DEV && doc.mediaId) {
    const blob = await MediaLibraryRepository.getBlob(doc.mediaId);
    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = doc.fileName || `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      return true;
    }
  }

  if (doc.accessMode === 'free' && doc.publicUrl) {
    const a = window.document.createElement('a');
    a.href = doc.publicUrl;
    a.download = doc.fileName || `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    a.click();
    return true;
  }

  return false;
}

const ENABLE_DEV_SIMULATED_OTP = import.meta.env.DEV;

export function DocumentGateModal({
  open,
  document: doc,
  projectId,
  projectName,
  onClose,
  onCompleted,
}: DocumentGateModalProps) {
  const reducedMotion = useReducedMotion();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'details' | 'otp' | 'done' | 'unavailable'>('details');
  const [otpInput, setOtpInput] = useState('');
  const [lastSignedUrl, setLastSignedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isOtpFlowActive = Boolean(doc?.accessMode === 'otp' && ENABLE_DEV_SIMULATED_OTP);
  const isOtpUnavailableInProd = Boolean(doc?.accessMode === 'otp' && !ENABLE_DEV_SIMULATED_OTP);

  useEffect(() => {
    if (open) {
      setFullName('');
      setPhone('');
      setEmail('');
      setOtpInput('');
      setLastSignedUrl(null);
      setStep('details');
      setError(null);
      setBusy(false);
    }
  }, [open, doc?.id]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const finalizeUnlock = async (verificationStatus: 'enquiry-captured' | 'demo-otp-simulated') => {
    if (!doc) return;
    setBusy(true);
    setError(null);
    const res = await PublicCmsApi.requestDocumentDownload({
      projectId,
      documentId: doc.id,
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      otpCode: verificationStatus === 'demo-otp-simulated' ? otpInput.trim() : undefined,
    });
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
      return;
    }

    const downloaded = await triggerDocumentDownload(doc, projectName, res.downloadUrl);
    setLastSignedUrl(res.downloadUrl);
    setBusy(false);
    if (!downloaded) {
      setStep('unavailable');
      onCompleted?.(doc);
      return;
    }
    setStep('done');
    onCompleted?.(doc);
  };

  const handleDetailsSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!doc) return;
    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!PHONE_REGEX.test(phone.trim())) {
      setError('Enter a valid mobile number (10–15 digits).');
      return;
    }
    setError(null);
    if (isOtpFlowActive) {
      setStep('otp');
      return;
    }
    if (isOtpUnavailableInProd) {
      setError(
        'SMS verification is not currently available for direct download. Please submit your request via the enquiry section below and our advisory team will share the file directly.',
      );
      return;
    }
    void finalizeUnlock('enquiry-captured');
  };

  const handleOtpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ENABLE_DEV_SIMULATED_OTP) return;
    if (otpInput.trim() !== SIMULATED_DEMO_OTP_CODE) {
      setError(`Invalid verification code. Enter dev preview code ${SIMULATED_DEMO_OTP_CODE}.`);
      return;
    }
    setError(null);
    void finalizeUnlock('demo-otp-simulated');
  };

  const inputClass =
    'mt-1.5 block w-full rounded-sm border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25';

  return (
    <AnimatePresence>
      {open && doc ? (
        <motion.div
          key="doc-gate-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-gate-title"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-deep/75 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 6 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-sm border border-border-strong bg-canvas shadow-md"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border bg-[#F7F3EA] px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="accent">
                    {doc.accessMode === 'otp' ? 'Verification Required' : 'Registration Required'}
                  </Badge>
                </div>
                <h3 id="doc-gate-title" className="mt-2 font-display text-2xl font-medium text-ink">
                  {doc.title}
                </h3>
                <p className="mt-0.5 text-xs text-ink-secondary">{projectName}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close download modal"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border text-ink-secondary hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5">
              {step === 'done' ? (
                <div className="space-y-4 text-center">
                  <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-status-available-bg text-status-available">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-display text-2xl font-medium text-ink">Download started</h4>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      Thank you — your request for this document has been recorded with the{' '}
                      {projectName} advisory desk.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {lastSignedUrl || (doc.accessMode === 'free' && doc.publicUrl) ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void triggerDocumentDownload(doc, projectName, lastSignedUrl)}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download Again</span>
                      </Button>
                    ) : null}
                    <Button variant="primary" size="sm" onClick={onClose}>
                      Done
                    </Button>
                  </div>
                </div>
              ) : step === 'unavailable' ? (
                <div className="space-y-4 text-center">
                  <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F4ECDD] text-[#7B5822]">
                    <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-display text-2xl font-medium text-ink">
                      Request recorded
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      The downloadable file for this document is currently unavailable online. Your
                      enquiry has been saved and our advisory team can share it directly.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <a
                      href="#enquire"
                      onClick={onClose}
                      className="inline-flex h-9 items-center justify-center rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Go to Enquiry Form
                    </a>
                    <Button variant="primary" size="sm" onClick={onClose}>
                      Close
                    </Button>
                  </div>
                </div>
              ) : step === 'otp' && ENABLE_DEV_SIMULATED_OTP ? (
                <form onSubmit={handleOtpSubmit} className="space-y-4" noValidate>
                  <div
                    role="note"
                    className="rounded-sm border border-[#8C5C1C]/40 bg-[#F4ECDD] p-3 text-xs text-[#6B4411]"
                  >
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Local Dev Verification Only
                    </p>
                    <p className="mt-1 leading-relaxed">
                      SMS verification is simulated in local development. Enter code{' '}
                      <strong className="font-mono text-sm tracking-[0.14em] text-ink">
                        {SIMULATED_DEMO_OTP_CODE}
                      </strong>{' '}
                      to continue for {phone}.
                    </p>
                  </div>

                  {error ? (
                    <p role="alert" className="rounded-sm bg-status-sold-bg px-3 py-2 text-xs text-status-sold">
                      {error}
                    </p>
                  ) : null}

                  <div>
                    <label
                      htmlFor="gate-otp"
                      className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                    >
                      6-Digit Verification Code
                    </label>
                    <input
                      id="gate-otp"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder={SIMULATED_DEMO_OTP_CODE}
                      className={`${inputClass} font-mono tracking-[0.2em]`}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setStep('details')}>
                      Back
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={busy}>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Verify &amp; Download</span>
                    </Button>
                  </div>
                </form>
              ) : isOtpUnavailableInProd ? (
                <div className="space-y-4">
                  <div
                    role="note"
                    className="rounded-sm border border-[#8C5C1C]/35 bg-[#F4ECDD] p-3.5 text-xs leading-relaxed text-[#6B4411]"
                  >
                    Direct SMS verification is currently unavailable for this document. Submit an
                    enquiry and our advisory team will share it directly with you.
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={onClose}>
                      Close
                    </Button>
                    <a
                      href="#enquire"
                      onClick={onClose}
                      className="inline-flex h-9 items-center justify-center rounded-sm bg-brand px-4 text-xs font-medium text-ink-inverse transition-colors hover:bg-brand-hover"
                    >
                      Request via Enquiry Form
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleDetailsSubmit} className="space-y-4" noValidate>
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary">
                    <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                    <span>
                      {isOtpFlowActive
                        ? 'Share your contact details to verify and download this project document.'
                        : 'Share your name and mobile number to access this project document.'}
                    </span>
                  </p>

                  {error ? (
                    <p role="alert" className="rounded-sm bg-status-sold-bg px-3 py-2 text-xs text-status-sold">
                      {error}
                    </p>
                  ) : null}

                  <div>
                    <label
                      htmlFor="gate-name"
                      className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                    >
                      Full Name *
                    </label>
                    <input
                      id="gate-name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gate-phone"
                      className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                    >
                      Mobile Number *
                    </label>
                    <input
                      id="gate-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98000 00000"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gate-email"
                      className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                    >
                      Email (Optional)
                    </label>
                    <input
                      id="gate-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={inputClass}
                    />
                  </div>

                  <p className="font-mono text-[10px] leading-relaxed text-ink-muted">
                    <Lock className="mr-1 inline h-3 w-3 align-text-bottom text-accent" aria-hidden="true" />
                    Your details are kept private and used solely to share requested project
                    information.
                  </p>

                  <Button type="submit" variant="primary" size="md" disabled={busy} className="w-full justify-center">
                    {isOtpFlowActive ? (
                      <span>Continue to Verification</span>
                    ) : (
                      <>
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Access Document</span>
                      </>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
