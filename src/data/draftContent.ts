export type ProductId = 'ft' | 'et' | 'notebook';

export interface DraftProduct {
  id: ProductId;
  shortName: string;
  fullName: string;
  displayLabel: string;
  description: string;
  features: readonly string[];
  ctaLabel: string;
  href: `https://draft.vastx.app/${ProductId}`;
}

export interface DraftPrinciple {
  id: 'free' | 'private' | 'offline';
  title: string;
  description: string;
}

export const PRODUCTS: readonly DraftProduct[] = [
  {
    id: 'ft',
    shortName: 'FT',
    fullName: 'Focus Tools',
    displayLabel: 'Focus Tools',
    description:
      'A timer tool designed to help you get things done, focus on your work and build better working habits too.',
    features: ['Pomodoro', 'Focus sessions', 'Time management'],
    ctaLabel: 'Open Draft FT',
    href: 'https://draft.vastx.app/ft',
  },
  {
    id: 'et',
    shortName: 'ET',
    fullName: 'Exam Tools',
    displayLabel: 'Exam Tools',
    description:
      'Everything you need to calculate, track and manage your academic performance.',
    features: ['GPA', 'Grades', 'Exam calculations'],
    ctaLabel: 'Open Draft ET',
    href: 'https://draft.vastx.app/et',
  },
  {
    id: 'notebook',
    shortName: 'Notebook',
    fullName: 'Draft Notebook',
    displayLabel: 'Notes and PDF workspace',
    description:
      'Write notes, organize your thoughts and work with PDFs in one place.',
    features: ['Notebooks', 'PDF reader', 'Annotations'],
    ctaLabel: 'Open Draft Notebook',
    href: 'https://draft.vastx.app/notebook',
  },
] as const;

export const PRINCIPLES: readonly DraftPrinciple[] = [
  {
    id: 'free',
    title: 'Free',
    description:
      'No subscriptions or paywalls. All Draft tools are free to use.',
  },
  {
    id: 'private',
    title: 'Private',
    description: 'Your work and personal data stay on your device.',
  },
  {
    id: 'offline',
    title: 'Offline',
    description:
      'Designed to work without an internet connection wherever supported.',
  },
] as const;

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export function getProductByPath(pathname: string): DraftProduct | undefined {
  const normalized = normalizePathname(pathname);
  return PRODUCTS.find((product) => `/${product.id}` === normalized);
}
