import {
  Briefcase,
  Compass,
  Factory,
  GraduationCap,
  Hospital,
  Landmark,
  MapPin,
  Plane,
  Route,
  ShoppingBag,
  TrainFront,
  Trees,
  type LucideIcon,
} from 'lucide-react';
import type { LandmarkIconKey } from '@/types';

export const LANDMARK_ICON_MAP: Record<LandmarkIconKey, LucideIcon> = {
  route: Route,
  train: TrainFront,
  plane: Plane,
  factory: Factory,
  briefcase: Briefcase,
  'graduation-cap': GraduationCap,
  hospital: Hospital,
  'shopping-bag': ShoppingBag,
  trees: Trees,
  landmark: Landmark,
  'map-pin': MapPin,
  compass: Compass,
};

export const LANDMARK_ICON_OPTIONS: readonly { readonly key: LandmarkIconKey; readonly label: string }[] = [
  { key: 'route', label: 'Highway / Route' },
  { key: 'train', label: 'Rail / Metro' },
  { key: 'plane', label: 'Airport' },
  { key: 'factory', label: 'Industrial Park' },
  { key: 'briefcase', label: 'Business / Tech Hub' },
  { key: 'graduation-cap', label: 'School / Education' },
  { key: 'landmark', label: 'University / Civic' },
  { key: 'hospital', label: 'Healthcare' },
  { key: 'shopping-bag', label: 'Retail' },
  { key: 'trees', label: 'Park / Recreation' },
  { key: 'compass', label: 'Landmark / Hub' },
  { key: 'map-pin', label: 'General Pin' },
];
