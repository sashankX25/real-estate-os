import type { EntityId, ISODateString } from './common';
import type { LeadSource, LeadStatus } from './lead';

export type CmsRole = 'owner' | 'admin' | 'editor' | 'sales';

export type PublishState = 'draft' | 'in_review' | 'published' | 'archived';

export interface CmsSectionBlock<TProps = Record<string, unknown>> {
  readonly id: string;
  readonly type: string;
  readonly order: number;
  readonly visible: boolean;
  readonly props: TProps;
}

export type DocumentAccessMode = 'free' | 'enquiry' | 'otp';

export type ProjectDocumentType =
  | 'brochure'
  | 'floor-plan'
  | 'price-list'
  | 'masterplan'
  | 'legal'
  | 'other';

export interface ProjectDocument {
  readonly id: EntityId;
  readonly projectId: EntityId;
  readonly title: string;
  readonly type: ProjectDocumentType;
  readonly accessMode: DocumentAccessMode;
  readonly description?: string;
  /** References a binary Blob stored in IndexedDB (`reos-cms-media`). */
  readonly mediaId?: EntityId;
  readonly fileName?: string;
  readonly mimeType?: string;
  readonly fileSizeBytes?: number;
  /**
   * Optional static URL used ONLY for free demo documents.
   * Protected (`enquiry` / `otp`) documents must never rely on unrestricted public URLs in prod.
   */
  readonly publicUrl?: string;
  readonly storageBucket?: string;
  readonly storagePath?: string;
  readonly isPrivate?: boolean;
  readonly sortOrder: number;
  readonly updatedAt: ISODateString;
  readonly isDemoData?: boolean;
}

export type DocumentVerificationStatus =
  | 'not-required'
  | 'enquiry-captured'
  | 'demo-otp-simulated';

export interface DocumentDownloadLog {
  readonly id: EntityId;
  readonly documentId: EntityId;
  readonly documentTitle: string;
  readonly projectId: EntityId;
  readonly projectName: string;
  readonly leadId?: EntityId;
  readonly fullName?: string;
  readonly phone?: string;
  readonly accessMode: DocumentAccessMode;
  readonly verificationStatus: DocumentVerificationStatus;
  readonly source: LeadSource;
  readonly createdAt: ISODateString;
}

export type CmsMediaFolder =
  | 'general'
  | 'projects'
  | 'maps'
  | 'masterplans'
  | 'documents'
  | 'branding';

export interface CmsMediaItem {
  readonly id: EntityId;
  readonly name: string;
  readonly kind: 'image' | 'document' | 'svg';
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly width?: number;
  readonly height?: number;
  readonly folder: CmsMediaFolder;
  readonly alt: string;
  readonly focalPoint?: string;
  readonly storageBucket?: string;
  readonly storagePath?: string;
  readonly publicUrl?: string;
  readonly isPrivate?: boolean;
  readonly createdAt: ISODateString;
}

export interface LeadRemark {
  readonly id: EntityId;
  readonly author: string;
  readonly text: string;
  readonly createdAt: ISODateString;
}

export interface CmsEnquiryRecord {
  readonly id: EntityId;
  readonly projectId?: EntityId;
  readonly projectName?: string;
  readonly documentId?: EntityId;
  readonly documentTitle?: string;
  readonly masterplanUnitCode?: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email?: string;
  readonly message?: string;
  readonly consentAccepted: boolean;
  readonly source: LeadSource;
  readonly status: LeadStatus;
  readonly verificationStatus: 'none' | 'demo-otp-simulated';
  readonly remarks: readonly LeadRemark[];
  readonly createdAt: ISODateString;
  readonly updatedAt: ISODateString;
}
