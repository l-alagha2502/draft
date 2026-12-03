import React from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  Code2,
  FlaskConical,
  Globe,
  Landmark,
  Microscope,
  Music,
  Palette,
} from 'lucide-react';
import type { SubjectIconId } from '../../types/et';

export const SUBJECT_ICON_OPTIONS: { id: SubjectIconId; label: string }[] = [
  { id: 'book-open', label: 'Literature' },
  { id: 'calculator', label: 'Mathematics' },
  { id: 'atom', label: 'Physics' },
  { id: 'flask-conical', label: 'Chemistry' },
  { id: 'microscope', label: 'Biology' },
  { id: 'code-2', label: 'Computing' },
  { id: 'globe', label: 'Geography' },
  { id: 'landmark', label: 'History' },
  { id: 'palette', label: 'Art' },
  { id: 'music', label: 'Music' },
];

interface SubjectIconProps {
  icon?: SubjectIconId;
  className?: string;
}

export function SubjectIcon({ icon = 'book-open', className = 'w-4 h-4' }: SubjectIconProps) {
  switch (icon) {
    case 'atom':
      return <Atom className={className} aria-hidden="true" />;
    case 'calculator':
      return <Calculator className={className} aria-hidden="true" />;
    case 'flask-conical':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'globe':
      return <Globe className={className} aria-hidden="true" />;
    case 'code-2':
      return <Code2 className={className} aria-hidden="true" />;
    case 'landmark':
      return <Landmark className={className} aria-hidden="true" />;
    case 'palette':
      return <Palette className={className} aria-hidden="true" />;
    case 'music':
      return <Music className={className} aria-hidden="true" />;
    case 'microscope':
      return <Microscope className={className} aria-hidden="true" />;
    case 'book-open':
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}
