/**
 * Black-box mirror of the Kerygma domain models used by the deterministic seed.
 *
 * These types intentionally live in the test workspace instead of importing the
 * app source: the E2E suite must fail when the app's persisted contract changes,
 * not silently compile against an internal type.
 */

export type SermonStatus = 'idea' | 'draft' | 'ready';

export type BlockType =
  | 'opening'
  | 'verse'
  | 'point'
  | 'quote'
  | 'illustration'
  | 'application'
  | 'appeal'
  | 'note';

export interface SermonBlock {
  id: string;
  type: BlockType;
  title: string;
  content: string;
  reference?: string;
  author?: string;
  generateSlide: boolean;
  order: number;
  estimatedSeconds?: number;
}

export type SlideLayout =
  | 'cover'
  | 'title_body'
  | 'verse'
  | 'quote'
  | 'bullets'
  | 'image_full'
  | 'appeal'
  | 'freeform';

export interface SlideElement {
  id: string;
  kind: 'text' | 'image';
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  align?: 'left' | 'center' | 'right';
  color?: string;
  imageDataUrl?: string;
}

export interface Slide {
  id: string;
  blockId?: string;
  layout: SlideLayout;
  title: string;
  subtitle?: string;
  body: string;
  footer?: string;
  speakerNotes?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  imageDataUrl?: string;
  elements?: SlideElement[];
}

export interface SermonVersion {
  id: string;
  label: string;
  notes?: string;
  createdAt: string;
  themeId: string;
  blocksSnapshot: SermonBlock[];
  slidesSnapshot: Slide[];
}

export interface Sermon {
  id: string;
  title: string;
  subtitle?: string;
  status: SermonStatus;
  mainScripture?: string;
  tags: string[];
  seriesId?: string;
  seriesOrder?: number;
  themeId: string;
  authorName: string;
  targetDurationMin: number;
  blocks: SermonBlock[];
  slides: Slide[];
  versions: SermonVersion[];
  activeVersionLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Series {
  id: string;
  title: string;
  description?: string;
  themeTag?: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export type ChurchPresetContext = 'iasd' | 'general';

export interface Church {
  id: string;
  name: string;
  city?: string;
  district?: string;
  audienceProfile?: string;
  notes?: string;
  presetContext: ChurchPresetContext;
  createdAt: string;
  updatedAt: string;
}

export interface PreachingLog {
  id: string;
  sermonId: string;
  sermonTitleSnapshot: string;
  versionLabel?: string;
  churchId: string;
  preachedAt: string;
  occasion: string;
  durationMinutes?: number;
  postNotes?: string;
  createdAt: string;
}

export type ResourceType = 'quote' | 'illustration' | 'reference';

export interface ResourceItem {
  id: string;
  type: ResourceType;
  title: string;
  content: string;
  source?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: 'default';
  locale: 'pt-BR';
  uiTheme?: 'dark' | 'light';
  preacherName: string;
  defaultContext: ChurchPresetContext;
  wordsPerMinute: number;
  defaultThemeId: string;
  activeBibleId: string;
  occasions: string[];
}

export interface SeedData {
  settings: AppSettings[];
  sermons: Sermon[];
  series: Series[];
  churches: Church[];
  preachingLogs: PreachingLog[];
  resources: ResourceItem[];
}
