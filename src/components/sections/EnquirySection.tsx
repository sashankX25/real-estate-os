import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { Surface } from '@/components/ui/Surface';
import { ROUTES } from '@/config/routes';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import { MOTION_EASE } from '@/lib/motion';
import { PRIVACY_NOTICE_VERSION } from '@/lib/privacy/consent';
import { markProjectEnquirySubmitted } from '@/lib/privacy/enquiryPromptStorage';
import type { CompanyProfile, ProjectRecord } from '@/types';

interface FormValues {
  fullName: string;
  phone: string;
  email: string;
  projectId: string;
  message: string;
  consent: boolean;
  marketingOptIn: boolean;
  website: string; // honeypot
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

interface SubmittedReceipt {
  readonly referenceId: string;
  readonly fullName: string;
  readonly projectLabel: string;
}

export interface EnquirySectionProps {
  readonly company: CompanyProfile;
  readonly projects: readonly ProjectRecord[];
  readonly preselectedProjectId?: string;
  readonly eyebrow?: string;
  readonly headline?: string;
  readonly description?: string;
  readonly submitLabel?: string;
}

const PHONE_REGEX = /^[+\d][\d\s-]{8,18}\d$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!PHONE_REGEX.test(values.phone.trim())) {
    errors.phone = 'Enter a valid phone number (10–15 digits).';
  }
  if (values.email.trim() && !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.consent) {
    errors.consent = 'Please confirm consent to proceed.';
  }

  return errors;
}

export function EnquirySection({
  company,
  projects,
  preselectedProjectId,
  eyebrow = 'Private Enquiry',
  headline = 'Begin a conversation.',
  description = 'Request project briefs, schedule a guided advisory call, or discuss an exclusive development mandate.',
  submitLabel = 'Submit Enquiry',
}: EnquirySectionProps) {
  const reducedMotion = useReducedMotion();
  const [values, setValues] = useState<FormValues>({
    fullName: '',
    phone: '',
    email: '',
    projectId: preselectedProjectId ?? '',
    message: '',
    consent: false,
    marketingOptIn: false,
    website: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);

  useEffect(() => {
    if (preselectedProjectId) {
      setValues((prev) => ({ ...prev, projectId: preselectedProjectId }));
      setReceipt(null);
    }
  }, [preselectedProjectId]);

  const handleFieldChange = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const matchedProject = projects.find((p) => p.id === values.projectId);
    const noticeVersion = company.legal?.privacyNoticeVersion?.trim() || PRIVACY_NOTICE_VERSION;
    const sourcePage = typeof window !== 'undefined' ? window.location.pathname : '';
    setSubmitting(true);
    setSubmitError(null);

    const res = await PublicCmsApi.submitEnquiry({
      projectId: matchedProject?.id,
      projectSlug: matchedProject?.slug,
      projectName: matchedProject ? matchedProject.name : 'General Advisory',
      fullName: values.fullName,
      phone: values.phone,
      email: values.email,
      message: values.message,
      consentAccepted: values.consent,
      consentNoticeVersion: noticeVersion,
      marketingOptIn: values.marketingOptIn,
      sourcePage,
      website: values.website,
      source: preselectedProjectId ? 'microsite-enquiry' : 'corporate-contact',
    });

    setSubmitting(false);
    if (!res.ok) {
      setSubmitError(res.error);
      return;
    }

    if (matchedProject?.slug) {
      markProjectEnquirySubmitted(matchedProject.slug);
    }
    setReceipt({
      referenceId: res.enquiry.referenceId,
      fullName: res.enquiry.fullName,
      projectLabel: matchedProject ? matchedProject.name : 'General Advisory',
    });
    setErrors({});
  };

  const handleReset = () => {
    setReceipt(null);
    setValues({
      fullName: '',
      phone: '',
      email: '',
      projectId: preselectedProjectId ?? '',
      message: '',
      consent: false,
      marketingOptIn: false,
      website: '',
    });
    setErrors({});
  };

  const inputBaseClass =
    'mt-2 block w-full rounded-sm border bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25';

  return (
    <Section id="enquire" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              {eyebrow}
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              {headline}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-secondary">
              {description}
            </p>

            {company.contact.officeAddress.trim() ||
            company.contact.phone.trim() ||
            company.contact.email.trim() ? (
              <div className="mt-8 space-y-4 border-t border-border pt-7 text-sm text-ink-secondary">
                {company.contact.officeAddress.trim() ? (
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>{company.contact.officeAddress}</span>
                  </div>
                ) : null}
                {company.contact.phone.trim() ? (
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>{company.contact.phone}</span>
                  </div>
                ) : null}
                {company.contact.email.trim() ? (
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>{company.contact.email}</span>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-8 border-t border-border pt-6 text-xs leading-relaxed text-ink-muted">
                Submit an enquiry and our advisory desk will share direct office contact details and
                project documentation.
              </p>
            )}
          </div>

          <div className="lg:col-span-7">
            <Surface variant="elevated" className="p-6 sm:p-9">
              {receipt ? (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: MOTION_EASE.editorial }}
                  role="status"
                  aria-live="polite"
                  className="py-4"
                >
                  <CheckCircle2 className="h-9 w-9 text-status-available" aria-hidden="true" />
                  <h3 className="mt-4 font-display text-3xl font-medium text-ink">
                    Enquiry received, {receipt.fullName}.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
                    Your enquiry for <strong className="font-semibold text-ink">{receipt.projectLabel}</strong>{' '}
                    has been received by the {company.brandName} advisory team. We will follow up
                    shortly.
                  </p>
                  <p className="mt-4 inline-flex rounded-sm border border-border bg-surface-muted px-3 py-1.5 font-mono text-xs text-ink">
                    Reference: {receipt.referenceId}
                  </p>
                  <div className="mt-7">
                    <Button variant="secondary" onClick={handleReset}>
                      Submit Another Enquiry
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
                  {submitError ? (
                    <p role="alert" className="rounded-sm bg-status-sold-bg px-3.5 py-2.5 text-xs text-status-sold">
                      {submitError}
                    </p>
                  ) : null}
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="enquiry-name" className="block text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                        Full Name *
                      </label>
                      <input
                        id="enquiry-name"
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        value={values.fullName}
                        onChange={(e) => handleFieldChange('fullName', e.target.value)}
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={errors.fullName ? 'enquiry-name-error' : undefined}
                        placeholder="e.g. Ananya Rao"
                        className={`${inputBaseClass} ${errors.fullName ? 'border-status-sold' : 'border-border-strong'}`}
                      />
                      {errors.fullName ? (
                        <p id="enquiry-name-error" role="alert" className="mt-1.5 text-xs text-status-sold">
                          {errors.fullName}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label htmlFor="enquiry-phone" className="block text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                        Phone Number *
                      </label>
                      <input
                        id="enquiry-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        value={values.phone}
                        onChange={(e) => handleFieldChange('phone', e.target.value)}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? 'enquiry-phone-error' : undefined}
                        placeholder="+91 98765 43210"
                        className={`${inputBaseClass} ${errors.phone ? 'border-status-sold' : 'border-border-strong'}`}
                      />
                      {errors.phone ? (
                        <p id="enquiry-phone-error" role="alert" className="mt-1.5 text-xs text-status-sold">
                          {errors.phone}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="enquiry-email" className="block text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                        Email (Optional)
                      </label>
                      <input
                        id="enquiry-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={values.email}
                        onChange={(e) => handleFieldChange('email', e.target.value)}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'enquiry-email-error' : undefined}
                        placeholder="you@example.com"
                        className={`${inputBaseClass} ${errors.email ? 'border-status-sold' : 'border-border-strong'}`}
                      />
                      {errors.email ? (
                        <p id="enquiry-email-error" role="alert" className="mt-1.5 text-xs text-status-sold">
                          {errors.email}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label htmlFor="enquiry-project" className="block text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                        Interest Area
                      </label>
                      <select
                        id="enquiry-project"
                        name="projectId"
                        value={values.projectId}
                        onChange={(e) => handleFieldChange('projectId', e.target.value)}
                        className={`${inputBaseClass} border-border-strong`}
                      >
                        <option value="">General Advisory / Mandate</option>
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enquiry-message" className="block text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                      Notes (Optional)
                    </label>
                    <textarea
                      id="enquiry-message"
                      name="message"
                      rows={3}
                      value={values.message}
                      onChange={(e) => handleFieldChange('message', e.target.value)}
                      placeholder="Preferred callback window, project interest, or mandate scope."
                      className={`${inputBaseClass} resize-y border-border-strong`}
                    />
                  </div>

                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="enquiry-website">Website</label>
                    <input
                      id="enquiry-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={values.website}
                      onChange={(e) => handleFieldChange('website', e.target.value)}
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-ink-secondary">
                      <input
                        id="enquiry-consent"
                        type="checkbox"
                        checked={values.consent}
                        onChange={(e) => handleFieldChange('consent', e.target.checked)}
                        aria-invalid={Boolean(errors.consent)}
                        aria-describedby={errors.consent ? 'enquiry-consent-error' : undefined}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded-xs border-border-strong accent-brand"
                      />
                      <span>
                        I consent to {company.brandName} storing and using these details solely to
                        respond to my enquiry, as described in the{' '}
                        <Link to={ROUTES.privacy} className="underline underline-offset-2 hover:text-ink">
                          Privacy Notice
                        </Link>
                        .
                      </span>
                    </label>
                    {errors.consent ? (
                      <p id="enquiry-consent-error" role="alert" className="mt-1 text-xs text-status-sold">
                        {errors.consent}
                      </p>
                    ) : null}

                    <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-ink-muted">
                      <input
                        id="enquiry-marketing-optin"
                        type="checkbox"
                        checked={values.marketingOptIn}
                        onChange={(e) => handleFieldChange('marketingOptIn', e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded-xs border-border-strong accent-brand"
                      />
                      <span>
                        Optional: Send me occasional updates on new launches or advisory briefings
                        from {company.brandName}.
                      </span>
                    </label>
                  </div>

                  <div className="pt-2">
                    <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full sm:w-auto">
                      {submitting ? 'Submitting…' : submitLabel}
                    </Button>
                  </div>
                </form>
              )}
            </Surface>
          </div>
        </div>
      </Container>
    </Section>
  );
}
