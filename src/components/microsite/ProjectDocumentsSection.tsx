import { useState } from 'react';
import { Download, FileText, Lock, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { formatBytes } from '@/lib/cms';
import { PublicCmsApi } from '@/lib/api/cmsClient';
import type { ProjectDocument } from '@/types';
import { DocumentGateModal, triggerDocumentDownload } from './DocumentGateModal';

export interface ProjectDocumentsSectionProps {
  readonly projectId: string;
  readonly projectName: string;
  readonly documents: readonly ProjectDocument[];
  readonly isDemoData?: boolean;
}

const DOC_TYPE_LABEL: Record<ProjectDocument['type'], string> = {
  brochure: 'Brochure',
  'floor-plan': 'Floor Plan',
  'price-list': 'Price List',
  masterplan: 'Masterplan',
  legal: 'Compliance',
  other: 'Document',
};

export function ProjectDocumentsSection({
  projectId,
  projectName,
  documents,
  isDemoData = false,
}: ProjectDocumentsSectionProps) {
  const [activeDoc, setActiveDoc] = useState<ProjectDocument | null>(null);
  const [freeNotice, setFreeNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  if (documents.length === 0) return null;

  const sorted = [...documents].sort((a, b) => a.sortOrder - b.sortOrder);

  const handleClick = async (doc: ProjectDocument) => {
    if (doc.accessMode === 'free') {
      const res = await PublicCmsApi.requestDocumentDownload({
        projectId,
        documentId: doc.id,
      });
      if (!res.ok) {
        setFreeNotice({
          kind: 'error',
          text: res.error || 'This document is currently unavailable. Please submit an enquiry to request it.',
        });
        window.setTimeout(() => setFreeNotice(null), 6000);
        return;
      }
      const downloaded = await triggerDocumentDownload(doc, projectName, res.downloadUrl);
      if (!downloaded) {
        setFreeNotice({
          kind: 'error',
          text: 'This document file is currently unavailable. Please contact our advisory team via the enquiry form.',
        });
        window.setTimeout(() => setFreeNotice(null), 6000);
        return;
      }
      setFreeNotice({ kind: 'ok', text: `Downloading "${doc.title}".` });
      window.setTimeout(() => setFreeNotice(null), 4000);
      return;
    }
    setActiveDoc(doc);
  };

  return (
    <Section id="documents" tone="muted" spacing="default" className="scroll-mt-16 border-t border-border">
      <Container>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                Project Dossier &amp; Downloads
              </p>
              {isDemoData ? <Badge tone="neutral">Illustrative</Badge> : null}
            </div>
            <h2 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
              Brochures, plans &amp; schedules.
            </h2>
          </div>
          {freeNotice ? (
            <p
              role={freeNotice.kind === 'error' ? 'alert' : 'status'}
              className={`font-mono text-[11px] ${
                freeNotice.kind === 'error' ? 'text-status-sold' : 'text-status-available'
              }`}
            >
              {freeNotice.text}
            </p>
          ) : null}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sorted.map((doc) => (
            <article
              key={doc.id}
              className="flex flex-col justify-between gap-4 rounded-sm border border-border-strong bg-surface p-5 shadow-xs"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                    <FileText className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    {DOC_TYPE_LABEL[doc.type]}
                  </span>
                  {doc.accessMode === 'free' ? (
                    <Badge tone="neutral" className="text-[9px]">Open Download</Badge>
                  ) : doc.accessMode === 'otp' ? (
                    <Badge tone="accent" className="text-[9px]">
                      <ShieldCheck className="mr-1 inline h-3 w-3" aria-hidden="true" />
                      Verification
                    </Badge>
                  ) : (
                    <Badge tone="accent" className="text-[9px]">
                      <Lock className="mr-1 inline h-3 w-3" aria-hidden="true" />
                      Registration
                    </Badge>
                  )}
                </div>

                <h3 className="mt-3 font-display text-2xl font-medium leading-tight text-ink">
                  {doc.title}
                </h3>
                {doc.description ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {doc.description}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="truncate font-mono text-[10px] text-ink-muted">
                  {doc.fileSizeBytes ? formatBytes(doc.fileSizeBytes) : doc.fileName || 'Project Brief'}
                </span>
                <Button
                  variant={doc.accessMode === 'free' ? 'secondary' : 'primary'}
                  size="sm"
                  className="shrink-0 whitespace-nowrap"
                  onClick={() => void handleClick(doc)}
                >
                  {doc.accessMode === 'free' ? (
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {doc.accessMode === 'free'
                      ? 'Download'
                      : doc.accessMode === 'otp'
                        ? 'Verify & Download'
                        : 'Request Document'}
                  </span>
                </Button>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-4 font-mono text-[10px] text-ink-muted">
          Selected documents require brief contact registration before download.
        </p>
      </Container>

      <DocumentGateModal
        open={Boolean(activeDoc)}
        document={activeDoc}
        projectId={projectId}
        projectName={projectName}
        onClose={() => setActiveDoc(null)}
      />
    </Section>
  );
}
