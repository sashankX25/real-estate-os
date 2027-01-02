import { AlertTriangle, FileCheck2, Shield } from 'lucide-react';
import { Badge, Surface } from '@/components/ui';
import { CONSENT_VERSION, PRIVACY_NOTICE_VERSION } from '@/lib/privacy/consent';
import type { CompanyLegalConfig, CompanyProfile, LegalDocumentCopy } from '@/types';

const LEGAL_DOCS: readonly {
  readonly key: 'privacyNotice' | 'cookiePolicy' | 'termsOfUse' | 'legalDisclaimer' | 'grievancePage';
  readonly label: string;
  readonly route: string;
}[] = [
  { key: 'privacyNotice', label: 'Privacy Notice', route: '/privacy' },
  { key: 'cookiePolicy', label: 'Cookie Policy', route: '/cookies' },
  { key: 'termsOfUse', label: 'Terms of Use', route: '/terms' },
  { key: 'legalDisclaimer', label: 'Legal Disclaimer', route: '/disclaimer' },
  { key: 'grievancePage', label: 'Grievance Redressal', route: '/grievance' },
];

export interface LegalSettingsPanelProps {
  readonly company: CompanyProfile;
  readonly onChange: (next: CompanyProfile) => void;
  readonly inputClass: string;
}

export function LegalSettingsPanel({ company, onChange, inputClass }: LegalSettingsPanelProps) {
  const legal: CompanyLegalConfig = {
    privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
    cookiePolicyVersion: CONSENT_VERSION,
    ecommerceApplicability: 'review',
    ...(company.legal ?? {}),
  };

  const updateLegal = <K extends keyof CompanyLegalConfig>(
    key: K,
    val: CompanyLegalConfig[K],
  ) => {
    onChange({
      ...company,
      legal: {
        ...legal,
        [key]: val,
      },
    });
  };

  const updateDoc = (
    docKey: (typeof LEGAL_DOCS)[number]['key'],
    patch: Partial<LegalDocumentCopy>,
  ) => {
    const existing: LegalDocumentCopy = legal[docKey] ?? {
      published: false,
      title: '',
      body: '',
      lastUpdated: '',
    };
    updateLegal(docKey, { ...existing, ...patch });
  };

  const missingFields = [
    !legal.entityRegistrationId?.trim() && 'Entity Registration ID (CIN / LLPIN / GSTIN)',
    !legal.privacyEmail?.trim() && 'Privacy Contact Email',
    !legal.grievanceOfficerName?.trim() && 'Grievance Officer Name',
    !legal.grievanceOfficerEmail?.trim() && 'Grievance Officer Email',
    !company.contact.officeAddress.trim() && 'Registered Office Address',
  ].filter(Boolean) as string[];

  return (
    <Surface variant="elevated" className="space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Shield className="h-5 w-5 text-accent" aria-hidden="true" />
            Legal, India Privacy (DPDP) &amp; Grievance Settings
          </h2>
          <p className="text-xs text-ink-muted">
            Unprovided entity or officer fields are omitted publicly (never fabricated). Complete
            before publishing final legal pages.
          </p>
        </div>
        <Badge tone={missingFields.length > 0 ? 'accent' : 'available'}>
          {missingFields.length > 0 ? `${missingFields.length} Pending` : 'Complete'}
        </Badge>
      </div>

      {missingFields.length > 0 ? (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-sm border border-[#C48B3B]/45 bg-[#FDF6E8] p-3.5 text-xs text-[#6B4411]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Unverified legal fields (omitted from public pages):</p>
            <ul className="mt-1 list-disc pl-4">
              {missingFields.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="lg-priv-ver" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Privacy Notice Version
          </label>
          <input
            id="lg-priv-ver"
            value={legal.privacyNoticeVersion}
            onChange={(e) => updateLegal('privacyNoticeVersion', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lg-cookie-ver" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Cookie Policy Version
          </label>
          <input
            id="lg-cookie-ver"
            value={legal.cookiePolicyVersion}
            onChange={(e) => updateLegal('cookiePolicyVersion', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lg-entity-id" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Entity ID (CIN / LLPIN / GSTIN)
          </label>
          <input
            id="lg-entity-id"
            placeholder="Leave blank if pending"
            value={legal.entityRegistrationId ?? ''}
            onChange={(e) => updateLegal('entityRegistrationId', e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lg-priv-email" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Privacy Contact Email
          </label>
          <input
            id="lg-priv-email"
            type="email"
            value={legal.privacyEmail ?? ''}
            onChange={(e) => updateLegal('privacyEmail', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lg-retention" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Data Retention Summary
          </label>
          <input
            id="lg-retention"
            placeholder="e.g. Enquiry records retained until resolved or withdrawal requested"
            value={legal.dataRetentionSummary ?? ''}
            onChange={(e) => updateLegal('dataRetentionSummary', e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lg-go-name" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Grievance Officer Name
          </label>
          <input
            id="lg-go-name"
            value={legal.grievanceOfficerName ?? ''}
            onChange={(e) => updateLegal('grievanceOfficerName', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lg-go-desig" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Grievance Officer Designation
          </label>
          <input
            id="lg-go-desig"
            value={legal.grievanceOfficerDesignation ?? ''}
            onChange={(e) => updateLegal('grievanceOfficerDesignation', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lg-go-email" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Grievance Officer Email
          </label>
          <input
            id="lg-go-email"
            type="email"
            value={legal.grievanceOfficerEmail ?? ''}
            onChange={(e) => updateLegal('grievanceOfficerEmail', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lg-go-phone" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Grievance Officer Phone
          </label>
          <input
            id="lg-go-phone"
            value={legal.grievanceOfficerPhone ?? ''}
            onChange={(e) => updateLegal('grievanceOfficerPhone', e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {/* E-Commerce Rules Review Status */}
      <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lg-ecom" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Consumer Protection (E-Commerce) Rules, 2020
          </label>
          <select
            id="lg-ecom"
            value={legal.ecommerceApplicability}
            onChange={(e) =>
              updateLegal(
                'ecommerceApplicability',
                e.target.value as CompanyLegalConfig['ecommerceApplicability'],
              )
            }
            className={inputClass}
          >
            <option value="review">Under Legal Review</option>
            <option value="not_applicable">Not Applicable (Advisory / Informational Only)</option>
            <option value="applicable">Applicable (Online Bookings / Transactions)</option>
          </select>
        </div>
        <div>
          <label htmlFor="lg-ecom-note" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Legal Review Note
          </label>
          <input
            id="lg-ecom-note"
            value={legal.ecommerceNote ?? ''}
            onChange={(e) => updateLegal('ecommerceNote', e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {/* Editable Legal Routes */}
      <div className="space-y-4 border-t border-border pt-4">
        <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-accent">
          <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
          Public Legal Pages (Unpublished pages remain noindex &amp; excluded from sitemap.xml)
        </p>

        {LEGAL_DOCS.map(({ key, label, route }) => {
          const doc = legal[key];
          return (
            <div key={key} className="space-y-2.5 rounded-sm border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-ink">{label}</h3>
                  <span className="font-mono text-[10px] text-ink-muted">{route}</span>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={Boolean(doc?.published)}
                    onChange={(e) => updateDoc(key, { published: e.target.checked })}
                    className="h-3.5 w-3.5 accent-brand"
                  />
                  <span>{doc?.published ? 'Published (indexable)' : 'Draft (noindex)'}</span>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  placeholder={`${label} heading`}
                  aria-label={`${label} title`}
                  value={doc?.title ?? ''}
                  onChange={(e) => updateDoc(key, { title: e.target.value })}
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-ink sm:col-span-2"
                />
                <input
                  type="date"
                  aria-label={`${label} last updated date`}
                  value={doc?.lastUpdated ?? ''}
                  onChange={(e) => updateDoc(key, { lastUpdated: e.target.value })}
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-ink"
                />
              </div>
              <textarea
                rows={3}
                aria-label={`${label} body copy`}
                placeholder={`Enter counsel-approved ${label.toLowerCase()} text (blank lines separate paragraphs). Leave blank until reviewed.`}
                value={doc?.body ?? ''}
                onChange={(e) => updateDoc(key, { body: e.target.value })}
                className="block w-full rounded-sm border border-border-strong bg-surface px-2.5 py-2 text-xs leading-relaxed text-ink"
              />
            </div>
          );
        })}
      </div>
    </Surface>
  );
}
