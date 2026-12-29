export type CmsRole = 'owner' | 'admin' | 'editor' | 'sales';

export type PublishState = 'draft' | 'in_review' | 'published' | 'archived';

export interface CmsSectionBlock<TProps = Record<string, unknown>> {
  readonly id: string;
  readonly type: string;
  readonly order: number;
  readonly visible: boolean;
  readonly props: TProps;
}
