import { useState } from 'react';
import { CheckCircle2, Image as ImageIcon, Plus, RotateCcw, Save, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Surface } from '@/components/ui';
import { useDocumentMeta } from '@/hooks';
import { CompanySettingsRepository, MERAKI_BRAND_PRESET } from '@/lib/cms';
import type { CompanyProfile } from '@/types';
import { MediaPickerModal } from './AdminMediaLibraryPage';

export function AdminSettingsPage() {
  useDocumentMeta({
    title: 'Company Settings — Real Estate OS CMS',
    description: 'Manage brand identity, Meraki Prop Solutions preset, contact details, social links, and SEO.',
  });

  const [company, setCompany] = useState<CompanyProfile>(() => CompanySettingsRepository.get());
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const inputClass =
    'mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25';

  const handleSave = () => {
    CompanySettingsRepository.save({ ...company, brandPreset: 'custom' });
    setFeedback('Saved company settings locally (reflected immediately on the public site).');
  };

  const applyMerakiPreset = () => {
    setCompany(MERAKI_BRAND_PRESET);
    CompanySettingsRepository.applyPreset('meraki');
    setFeedback('Applied prepared Meraki Prop Solutions branding profile.');
  };

  const handleReset = () => {
    CompanySettingsRepository.reset();
    setCompany(CompanySettingsRepository.get());
    setFeedback('Reset company settings back to Meraki Prop Solutions default profile.');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
            Branding &amp; SEO
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium text-ink">Company Settings</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={applyMerakiPreset}>
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>Meraki Prop Solutions Preset</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleSave}>
            <Save className="h-3.5 w-3.5" />
            <span>Save Settings</span>
          </Button>
        </div>
      </div>

      {feedback ? (
        <div role="status" className="flex items-center gap-2 rounded-sm border border-status-available/35 bg-status-available-bg px-4 py-2.5 text-xs text-status-available">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      <Surface variant="elevated" className="space-y-5 p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <h2 className="font-display text-2xl font-medium text-ink">Brand Identity</h2>
          <Badge tone="neutral">{company.brandPreset ?? 'demo'}</Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cs-brand" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Brand Name
            </label>
            <input
              id="cs-brand"
              value={company.brandName}
              onChange={(e) => setCompany((c) => ({ ...c, brandName: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="cs-legal" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Legal Name
            </label>
            <input
              id="cs-legal"
              value={company.legalName}
              onChange={(e) => setCompany((c) => ({ ...c, legalName: e.target.value }))}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="cs-tagline" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Tagline
          </label>
          <input
            id="cs-tagline"
            value={company.tagline}
            onChange={(e) => setCompany((c) => ({ ...c, tagline: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="cs-summary" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Company Summary
          </label>
          <textarea
            id="cs-summary"
            rows={2}
            value={company.summary}
            onChange={(e) => setCompany((c) => ({ ...c, summary: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Select Logo from Media</span>
          </Button>
          {company.logo?.url ? (
            <span className="font-mono text-[11px] text-ink-muted">Logo configured: {company.logo.alt}</span>
          ) : (
            <span className="font-mono text-[11px] text-ink-muted">Using typographic wordmark</span>
          )}
        </div>
      </Surface>

      <Surface variant="elevated" className="space-y-4 p-6">
        <h2 className="border-b border-border pb-3 font-display text-2xl font-medium text-ink">
          Contact Details &amp; Social Links
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cs-phone" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Phone
            </label>
            <input
              id="cs-phone"
              value={company.contact.phone}
              onChange={(e) =>
                setCompany((c) => ({ ...c, contact: { ...c.contact, phone: e.target.value } }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="cs-email" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Email
            </label>
            <input
              id="cs-email"
              value={company.contact.email}
              onChange={(e) =>
                setCompany((c) => ({ ...c, contact: { ...c.contact, email: e.target.value } }))
              }
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="cs-address" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Office Address
          </label>
          <input
            id="cs-address"
            value={company.contact.officeAddress}
            onChange={(e) =>
              setCompany((c) => ({ ...c, contact: { ...c.contact, officeAddress: e.target.value } }))
            }
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Social Links
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setCompany((c) => ({
                  ...c,
                  contact: {
                    ...c.contact,
                    socialLinks: [...c.contact.socialLinks, { label: 'Instagram', url: '' }],
                  },
                }))
              }
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Link</span>
            </Button>
          </div>
          {company.contact.socialLinks.map((link, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[140px_1fr_auto]">
              <input
                aria-label="Social label"
                value={link.label}
                onChange={(e) =>
                  setCompany((c) => ({
                    ...c,
                    contact: {
                      ...c.contact,
                      socialLinks: c.contact.socialLinks.map((s, i) =>
                        i === idx ? { ...s, label: e.target.value } : s,
                      ),
                    },
                  }))
                }
                className="rounded-sm border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
              />
              <input
                aria-label="Social URL"
                value={link.url}
                placeholder="https://..."
                onChange={(e) =>
                  setCompany((c) => ({
                    ...c,
                    contact: {
                      ...c.contact,
                      socialLinks: c.contact.socialLinks.map((s, i) =>
                        i === idx ? { ...s, url: e.target.value } : s,
                      ),
                    },
                  }))
                }
                className="rounded-sm border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setCompany((c) => ({
                    ...c,
                    contact: {
                      ...c.contact,
                      socialLinks: c.contact.socialLinks.filter((_, i) => i !== idx),
                    },
                  }))
                }
              >
                <Trash2 className="h-3.5 w-3.5 text-status-sold" />
              </Button>
            </div>
          ))}
        </div>
      </Surface>

      <Surface variant="elevated" className="space-y-4 p-6">
        <h2 className="border-b border-border pb-3 font-display text-2xl font-medium text-ink">
          Default SEO
        </h2>
        <div>
          <label htmlFor="cs-seo-title" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            SEO Title
          </label>
          <input
            id="cs-seo-title"
            value={company.seo.title}
            onChange={(e) =>
              setCompany((c) => ({ ...c, seo: { ...c.seo, title: e.target.value } }))
            }
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="cs-seo-desc" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            SEO Description
          </label>
          <textarea
            id="cs-seo-desc"
            rows={2}
            value={company.seo.description}
            onChange={(e) =>
              setCompany((c) => ({ ...c, seo: { ...c.seo, description: e.target.value } }))
            }
            className={inputClass}
          />
        </div>
      </Surface>

      <MediaPickerModal
        open={pickerOpen}
        filterKind="image"
        onClose={() => setPickerOpen(false)}
        onSelect={(item, url) => {
          if (!url) return;
          setCompany((c) => ({
            ...c,
            logo: { id: item.id, url, alt: item.alt, kind: item.kind === 'svg' ? 'svg' : 'image' },
          }));
        }}
      />
    </div>
  );
}
