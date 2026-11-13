import type { NavigatorScreenParams } from '@react-navigation/native';

export interface MediaHouse {
  id: string;
  name: string;
  country: string;
  region?: string;
  language?: string;
  website: string;
  feedUrl: string | null;
  paywall?: boolean;
}

export interface UserProfile {
  name: string;
  country: string;
  phone: string;
  birthdate: string;
  email: string;
  blocked?: string[];
}

/** What the article screen needs to open and track an article. */
export interface ArticleRef {
  url: string;
  title: string;
  source: string;
}

export interface ArticleStats {
  readerCount: number;
  commentCount: number;
}

export interface Comment {
  id: string;
  uid: string;
  name: string;
  country: string;
  text: string;
  createdAt: Date | null;
  reportCount: number;
}

export interface SavedArticle extends ArticleRef {
  id: string;
  savedAt: Date | null;
}

export interface ReadListEntry {
  id: string; // media house id
  name: string;
  country: string;
}

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  MediaHouse: { mediaId: string };
  Article: ArticleRef;
  Contact: undefined;
};

export type TabParamList = {
  Today: undefined;
  Search: undefined;
  ReadList: undefined;
  Saved: undefined;
  Profile: undefined;
};
