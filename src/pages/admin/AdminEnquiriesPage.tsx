import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Mail,
  MessageSquarePlus,
  Phone,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Button, Surface } from '@/components/ui';
import { useDocumentMeta } from '@/hooks';
import {
  DocumentDownloadsRepository,
  EnquiriesRepository,
  ProjectsRepository,
  useCmsVersion,
} from '@/lib/cms';
import type { LeadStatus } from '@/types';

const STATUS_OPTIONS: readonly LeadStatus[] = [
  'new',
  'contacted',
  'site-visit',
  'qualified',
  'closed',
];

export function AdminEnquiriesPage() {
  useDocumentMeta({
    title: 'Enquiries Inbox — Real Estate OS CMS',
    description: 'Manage project enquiries, lead statuses, download history, and follow-up remarks.',
  });

  const cmsVersion = useCmsVersion();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [remarkText, setRemarkText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const projects = useMemo(() => {
    void cmsVersion;
    return ProjectsRepository.list();
  }, [cmsVersion]);

  const enquiries = useMemo(() => {
    void cmsVersion;
    return EnquiriesRepository.list().filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (projectFilter !== 'all' && e.projectId !== projectFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          e.fullName.toLowerCase().includes(q) ||
          e.phone.toLowerCase().includes(q) ||
          (e.email ?? '').toLowerCase().includes(q) ||
          (e.projectName ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cmsVersion, statusFilter, projectFilter, query]);

  const selected = enquiries.find((e) => e.id === selectedId) ?? enquiries[0] ?? null;

  const downloadHistory = useMemo(() => {
    void cmsVersion;
    if (!selected) return [];
    return DocumentDownloadsRepository.list().filter(
      (dl) => dl.leadId === selected.id || (selected.phone && dl.phone === selected.phone),
    );
  }, [cmsVersion, selected]);

  const handleStatusChange = (status: LeadStatus) => {
    if (!selected) return;
    EnquiriesRepository.updateStatus(selected.id, status);
    setFeedback(`Updated status for "${selected.fullName}" to ${status}.`);
  };

  const handleAddRemark = () => {
    if (!selected || !remarkText.trim()) return;
    const res = EnquiriesRepository.addRemark(selected.id, remarkText);
    if (res.ok) {
      setRemarkText('');
      setFeedback('Added follow-up remark.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="border-b border-border pb-4">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
          Lead Pipeline · Local Storage
        </p>
        <h1 className="mt-1 font-display text-4xl font-medium text-ink">Enquiries Inbox</h1>
      </div>

      {feedback ? (
        <div role="status" className="flex items-center gap-2 rounded-sm border border-status-available/35 bg-status-available-bg px-4 py-2 text-xs text-status-available">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, email, project..."
            className="block w-full rounded-sm border border-border-strong bg-surface py-1.5 pl-8 pr-3 text-xs text-ink"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as LeadStatus | 'all')}
          className="h-8 rounded-sm border border-border-strong bg-surface px-2.5 text-xs text-ink"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="h-8 rounded-sm border border-border-strong bg-surface px-2.5 text-xs text-ink"
        >
          <option value="all">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Surface variant="elevated" className="divide-y divide-border overflow-hidden p-0 lg:col-span-5">
          {enquiries.length === 0 ? (
            <p className="py-12 text-center text-xs text-ink-muted">No matching enquiries.</p>
          ) : (
            enquiries.map((enq) => (
              <button
                key={enq.id}
                type="button"
                onClick={() => setSelectedId(enq.id)}
                className={`block w-full cursor-pointer px-4 py-3.5 text-left transition-colors ${
                  selected?.id === enq.id
                    ? 'border-l-[3px] border-l-accent bg-[#F3EADB]'
                    : 'border-l-[3px] border-l-transparent hover:bg-surface-muted/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">{enq.fullName}</p>
                  <Badge tone={enq.status === 'new' ? 'accent' : 'neutral'} className="text-[9px]">
                    {enq.status}
                  </Badge>
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                  {enq.projectName || 'General Advisory'} · {enq.source}
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-secondary">{enq.phone}</p>
              </button>
            ))
          )}
        </Surface>

        <Surface variant="elevated" className="space-y-5 p-5 lg:col-span-7">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h2 className="font-display text-3xl font-medium text-ink">{selected.fullName}</h2>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                    {selected.projectName || 'General Advisory'} · {selected.source}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-ink-secondary">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-accent" />
                      {selected.phone}
                    </span>
                    {selected.email ? (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5 text-accent" />
                        {selected.email}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <label htmlFor="enq-status-select" className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-muted">
                    Lead Status
                  </label>
                  <select
                    id="enq-status-select"
                    value={selected.status}
                    onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
                    className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {selected.verificationStatus === 'demo-otp-simulated' ? (
                    <Badge tone="accent" className="text-[9px]">
                      <ShieldCheck className="mr-1 inline h-3 w-3" />
                      Demo OTP Simulated
                    </Badge>
                  ) : null}
                </div>
              </div>

              {selected.message ? (
                <div className="rounded-sm border border-border bg-surface-muted/50 p-3.5 text-xs leading-relaxed text-ink-secondary">
                  {selected.message}
                </div>
              ) : null}

              {/* Document Download History */}
              <div>
                <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink">
                  Document Download History
                </h3>
                {downloadHistory.length === 0 && !selected.documentTitle ? (
                  <p className="mt-1.5 text-xs text-ink-muted">No document downloads recorded.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {downloadHistory.map((dl) => (
                      <li
                        key={dl.id}
                        className="flex items-center justify-between gap-2 rounded-sm border border-border bg-surface px-3 py-2 text-xs"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate text-ink">
                          <Download className="h-3.5 w-3.5 shrink-0 text-accent" />
                          {dl.documentTitle}
                        </span>
                        <span className="font-mono text-[10px] text-ink-muted">
                          {dl.verificationStatus}
                        </span>
                      </li>
                    ))}
                    {downloadHistory.length === 0 && selected.documentTitle ? (
                      <li className="rounded-sm border border-border bg-surface px-3 py-2 text-xs text-ink">
                        {selected.documentTitle} ({selected.verificationStatus})
                      </li>
                    ) : null}
                  </ul>
                )}
              </div>

              {/* Follow-up Remarks */}
              <div className="space-y-3 border-t border-border pt-4">
                <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink">
                  Remarks &amp; Follow-Up Notes
                </h3>
                {selected.remarks.length > 0 ? (
                  <ul className="space-y-2">
                    {selected.remarks.map((rem) => (
                      <li key={rem.id} className="rounded-sm border border-border bg-[#F7F3EA] p-3 text-xs">
                        <p className="text-ink">{rem.text}</p>
                        <p className="mt-1 font-mono text-[9.5px] text-ink-muted">
                          {rem.author} · {new Date(rem.createdAt).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-ink-muted">No remarks added yet.</p>
                )}

                <div className="flex gap-2">
                  <input
                    aria-label="Add follow-up remark"
                    value={remarkText}
                    onChange={(e) => setRemarkText(e.target.value)}
                    placeholder="Add call note or next follow-up step..."
                    className="flex-1 rounded-sm border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
                  />
                  <Button variant="primary" size="sm" onClick={handleAddRemark}>
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    <span>Add Note</span>
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <p className="py-12 text-center text-xs text-ink-muted">Select an enquiry to inspect details.</p>
          )}
        </Surface>
      </div>
    </div>
  );
}
