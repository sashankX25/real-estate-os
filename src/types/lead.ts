import type { EntityId, ISODateString } from './common';

export type LeadStatus = 'new' | 'contacted' | 'site-visit' | 'qualified' | 'closed';

export type LeadSource =
  | 'corporate-contact'
  | 'microsite-enquiry'
  | 'brochure-download'
  | 'document-download'
  | 'site-visit-request'
  | 'masterplan-unit';

export interface LeadSubmission {
  readonly id: EntityId;
  readonly projectId?: EntityId;
  readonly masterplanUnitCode?: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email?: string;
  readonly message?: string;
  readonly consentAccepted: boolean;
  readonly source: LeadSource;
  readonly status: LeadStatus;
  readonly createdAt: ISODateString;
}
