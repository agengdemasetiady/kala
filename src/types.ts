export type ViewId = 'home' | 'tasks' | 'notes' | 'calendar' | 'patungan';

export type ThemeMode = 'light' | 'dark' | 'system';

export type TaskStatus = 'todo' | 'progress' | 'done';
export type TaskPriority = 'high' | 'normal' | 'low';

export interface Course {
  id: string;
  name: string;
  short: string;
  color: string;
  sks: number;
  lecturer?: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskAttachment {
  id: string;
  label: string;
  url: string;
  kind: 'drive' | 'docs' | 'lms' | 'github' | 'file' | 'link';
  /** Server-side uploaded file ID (R2 / D1) for clean deletion. */
  fileId?: string;
  sizeBytes?: number;
}

export interface TaskItem {
  id: string;
  title: string;
  courseId: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  status: TaskStatus;
  priority: TaskPriority;
  attachments: TaskAttachment[];
  subtasks: Subtask[];
  notes: string;
  pinned?: boolean;
}

export type NoteBlockType = 'text' | 'h1' | 'h2' | 'todo' | 'callout' | 'code' | 'formula' | 'divider';

export interface NoteBlock {
  id: string;
  type: NoteBlockType;
  text: string;
  done?: boolean;
}

export interface NotePage {
  id: string;
  title: string;
  courseId: string;
  pinned?: boolean;
  updatedAt: string;
  blocks: NoteBlock[];
}

export interface ClassSession {
  id: string;
  day: number; // 0 = Sen ... 6 = Min
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  courseId: string;
  room: string;
  type: 'Kuliah' | 'Praktikum' | 'Diskusi';
}

export interface PatunganMember {
  id: string;
  name: string;
  share: number;
  paid: boolean;
  /** Exact nominal paid so far (supports partial/installment payments, e.g. 7500 of 15000) */
  paidAmount?: number;
  paidAt?: string;
}

export interface PatunganItem {
  id: string;
  title: string;
  courseId?: string;
  holder: string;
  paymentMethod: string; // e.g., "BCA 7140882319" or "GoPay 0812-3456-7890"
  createdAt: string;
  splitMode: 'equal' | 'custom';
  members: PatunganMember[];
}

export interface NotifPrefs {
  h24: boolean;
  h2: boolean;
  morning: boolean;
  sound: boolean;
}

export type AvatarPresetId =
  | 'cowok-hoodie'
  | 'cowok-glasses'
  | 'cowok-sporty'
  | 'cewek-bob'
  | 'cewek-ponytail'
  | 'cewek-hijab';

export type CustomHairStyle =
  | 'guy-tousled'
  | 'guy-locs'
  | 'guy-parted'
  | 'guy-cap'
  | 'girl-bob'
  | 'girl-ponytail'
  | 'girl-wavy'
  | 'girl-hijab';

export interface CustomCartoonConfig {
  hairStyle: CustomHairStyle;
  skinColor: string;
  hairColor: string;
  accessory: 'none' | 'round-glasses' | 'square-glasses' | 'headphones';
  outfitColor: string;
  bgColor: string;
  expression: 'smile' | 'happy' | 'chill';
}

export interface AvatarConfig {
  kind: 'preset3d' | 'custom' | 'upload';
  artStyle?: 'clay3d' | 'ink';
  presetId: AvatarPresetId;
  custom: CustomCartoonConfig;
  uploadedDataUrl?: string;
}

export type DiceBearStyleId = 'avataaars' | 'adventurer' | 'personas' | 'notionists';
export type AvatarShape = 'circle' | 'square';

export interface DiceBearAvatarConfig {
  style: DiceBearStyleId;
  seed: string;
  shape: AvatarShape;
  backgroundColor: string; // 6-char hex without '#', or 'transparent'
  flip: boolean;
  /**
   * Dynamic per-style attribute overrides (e.g. top, hair, skinColor, hairColor,
   * eyes, eyebrows, brows, mouth, lips, glasses, accessories, facialHair, beard, clothing, body).
   * Special value 'none' sets the corresponding *Probability to 0;
   * '' / undefined lets the seed decide naturally.
   */
  overrides: Record<string, string>;
}

export interface UserProfile {
  name: string;
  semester: string;
  major: string;
  email?: string;
  nim?: string;
  isLoggedIn?: boolean;
  mood?: 'focus' | 'chill' | 'rush' | 'good';
  dicebear?: DiceBearAvatarConfig;
  avatar?: AvatarConfig;
}

export interface WorkspaceState {
  profile: UserProfile;
  courses: Course[];
  schedule: ClassSession[];
  tasks: TaskItem[];
  notes: NotePage[];
  patungan: PatunganItem[];
  notifPrefs: NotifPrefs;
}
