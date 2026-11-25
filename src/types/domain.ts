export type ThemePreference = 'light' | 'dark' | 'system';

export type IdeaStatus =
  | 'New'
  | 'Exploring'
  | 'Developing'
  | 'On Hold'
  | 'Archived';

export const IDEA_STATUSES: IdeaStatus[] = [
  'New',
  'Exploring',
  'Developing',
  'On Hold',
  'Archived',
];

export interface Profile {
  id: string;
  display_name: string | null;
  theme_preference: ThemePreference;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface Collection {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Idea {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  content_json: Record<string, unknown> | null;
  content_text: string | null;
  status: IdeaStatus | null;
  is_favourite: boolean;
  is_archived: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  category?: Category | null;
  tags?: Tag[];
  collections?: Collection[];
}

export interface DevelopmentEntry {
  id: string;
  idea_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface Reference {
  id: string;
  idea_id: string;
  user_id: string;
  url: string;
  title: string;
  description: string | null;
  created_at: string;
}

export interface Decision {
  id: string;
  idea_id: string;
  user_id: string;
  summary: string;
  rationale: string | null;
  created_at: string;
}

export interface IdeaRelationship {
  id: string;
  user_id: string;
  idea_a_id: string;
  idea_b_id: string;
  created_at: string;
}

export interface Attachment {
  id: string;
  idea_id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}
