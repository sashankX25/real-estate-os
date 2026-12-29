import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Download, FileText, Lock, ShieldCheck, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  DocumentDownloadsRepository,
  EnquiriesRepository,
  MediaLibraryRepository,
  SIMULATED_DEMO_OTP_CODE,
} from '@/lib/cms';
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
 * - Resolves IndexedDB binary Blob when `mediaId` is attached.
 * - Uses `publicUrl` only for free demo assets.
 * - Generates a clearly labelled placeholder text receipt for demo docs without uploaded binaries.
 */
export async function triggerDocumentDownload(
  doc: ProjectDocument,
  projectName: string,
): Promise<boolean> {
  if (doc.mediaId) {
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
    a.download = doc.fileName || true as unknown as string;
    a.click();
    return true;
  }

  // Clearly labelled demo placeholder file (never exposes protected prod URLs).
  const content = [
    `${projectName} — ${doc.title}`,
    `Document Type: ${doc.type}`,
    `Access Mode: ${doc.accessMode}`,
    `Status: ILLUSTRATIVE DEMO PLACEHOLDER (no binary uploaded in CMS Media Library)`,
    `Generated: ${new Date().toISOString()}`,
    '',
    'Upload a real PDF inside Admin CMS → Media Library and attach it to this document.',
    'Phase 5–6 will serve protected documents via signed Supabase Storage URLs.',
  ].join('\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = window.document.createElement('a');
  a.href = url;
  a.download = doc.fileName || `${doc.id}-demo.txt`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}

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
  const [step, setStep] = useState<'details' | 'otp' | 'done'>('details');
  const [otpInput, setOtpInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setFullName('');
      setPhone('');
      setEmail('');
      setOtpInput('');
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
    const leadRes = EnquiriesRepository.create({
      projectId,
      projectName,
      documentId: doc.id,
      documentTitle: doc.title,
      fullName,
      phone,
      email,
      message: `Requested document download: ${doc.title} (${doc.accessMode}).`,
      consentAccepted: true,
      source: 'document-download',
      verificationStatus: verificationStatus === 'demo-otp-simulated' ? 'demo-otp-simulated' : 'none',
    });

    DocumentDownloadsRepository.record({
      documentId: doc.id,
      documentTitle: doc.title,
      projectId,
      projectName,
      leadId: leadRes.ok ? leadRes.enquiry.id : undefined,
      fullName: fullName.trim(),
      phone: phone.trim(),
      accessMode: doc.accessMode,
      verificationStatus,
      source: 'document-download',
    });

    await triggerDocumentDownload(doc, projectName);
    setBusy(false);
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
    if (doc.accessMode === 'otp') {
      setStep('otp');
      return;
    }
    void finalizeUnlock('enquiry-captured');
  };

  const handleOtpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (otpInput.trim() !== SIMULATED_DEMO_OTP_CODE) {
      setError(`Invalid demo OTP code. Enter the simulated code ${SIMULATED_DEMO_OTP_CODE}.`);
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
                    {doc.accessMode === 'otp' ? 'Simulated OTP Gate' : 'Enquiry Required'}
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
                      Recorded in the local CMS Enquiry Inbox and Document Download Log
                      {doc.accessMode === 'otp'
                        ? ' with status: demo-otp-simulated (not real verification).'
                        : '.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void triggerDocumentDownload(doc, projectName)}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Again</span>
                    </Button>
                    <Button variant="primary" size="sm" onClick={onClose}>
                      Done
                    </Button>
                  </div>
                </div>
              ) : step === 'otp' ? (
                <form onSubmit={handleOtpSubmit} className="space-y-4" noValidate>
                  <div
                    role="note"
                    className="rounded-sm border border-[#8C5C1C]/40 bg-[#F4ECDD] p-3 text-xs text-[#6B4411]"
                  >
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Simulated OTP — Demo Only (Not Real Verification)
                    </p>
                    <p className="mt-1 leading-relaxed">
                      Enter demo code{' '}
                      <strong className="font-mono text-sm tracking-[0.14em] text-ink">
                        {SIMULATED_DEMO_OTP_CODE}
                      </strong>{' '}
                      to test the gated flow for {phone}. Real SMS verification and signed delivery
                      arrive in Phases 5–6.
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
                      6-Digit Simulated OTP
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
              ) : (
                <form onSubmit={handleDetailsSubmit} className="space-y-4" noValidate>
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary">
                    <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                    <span>
                      {doc.accessMode === 'otp'
                        ? 'Provide your contact details to proceed to the simulated phone verification (demo OTP) step.'
                        : 'Share your name and mobile number to unlock this project document.'}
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
                    Demo Phase 4: records locally in browser CMS storage only. No real SMS or
                    external transmission occurs.
                  </p>

                  <Button type="submit" variant="primary" size="md" disabled={busy} className="w-full justify-center">
                    {doc.accessMode === 'otp' ? (
                      <span>Send Demo OTP</span>
                    ) : (
                      <>
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Unlock &amp; Download</span>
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
