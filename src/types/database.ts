export type Access = "free" | "premium";
export type PublishStatus = "published" | "draft";
export type MovieKind = "film" | "documentary" | "short";
export type Currency = "AOA" | "USD";
export type UserRole = "admin" | "user";

export type Profile = {
  id: string;
  display_name: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Genre = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type Movie = {
  id: string;
  title: string;
  slug: string;
  kind: MovieKind;
  synopsis: string | null;
  release_year: number | null;
  duration_minutes: number | null;
  age_rating: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  youtube_url: string | null;
  trailer_url: string | null;
  video_path: string | null;
  rating: number;
  access: Access;
  status: PublishStatus;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
};

export type Series = {
  id: string;
  title: string;
  slug: string;
  synopsis: string | null;
  release_year: number | null;
  age_rating: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  trailer_url: string | null;
  rating: number;
  access: Access;
  status: PublishStatus;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
};

export type Season = {
  id: string;
  series_id: string;
  number: number;
  title: string | null;
  created_at: string;
};

export type Episode = {
  id: string;
  season_id: string;
  number: number;
  title: string;
  synopsis: string | null;
  duration_minutes: number | null;
  poster_path: string | null;
  youtube_url: string | null;
  video_path: string | null;
  access: Access;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
};

export type Author = {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  photo_path: string | null;
  created_at: string;
  updated_at: string;
};

export type Book = {
  id: string;
  title: string;
  slug: string;
  synopsis: string | null;
  author_id: string | null;
  cover_path: string | null;
  file_path: string | null;
  format: "pdf" | "epub";
  pages: number | null;
  language: string | null;
  publisher: string | null;
  published_at: string | null;
  rating: number;
  access: Access;
  status: PublishStatus;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  authors?: Pick<Author, "id" | "name" | "slug"> | null;
};

export type Plan = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: Currency;
  duration_days: number;
  features: string[];
  is_active: boolean;
  is_most_popular: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type SubscriptionStatus =
  | "pending"
  | "active"
  | "expired"
  | "rejected"
  | "cancelled";

export type Subscription = {
  id: string;
  user_id: string;
  plan_id: string;
  status: SubscriptionStatus;
  starts_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  plans?: Pick<Plan, "id" | "name" | "price" | "currency"> | null;
};

export type PaymentProofStatus = "pending" | "approved" | "rejected";

export type PaymentProof = {
  id: string;
  user_id: string;
  plan_id: string;
  subscription_id: string | null;
  amount: number;
  currency: Currency;
  method: string;
  reference: string | null;
  file_path: string;
  status: PaymentProofStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  plans?: Pick<Plan, "name" | "duration_days"> | null;
  profiles?: Pick<Profile, "display_name" | "role"> & { id: string } | null;
};

export type OnlinePaymentProvider = "paypal" | "multicaixa" | "stripe";
export type OnlinePaymentStatus = "pending" | "completed" | "failed" | "expired";

export type OnlinePayment = {
  id: string;
  user_id: string;
  plan_id: string;
  subscription_id: string | null;
  provider: OnlinePaymentProvider;
  provider_ref: string;
  amount: number;
  currency: Currency;
  status: OnlinePaymentStatus;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
  plans?: Pick<Plan, "name" | "duration_days" | "price" | "currency"> | null;
  profiles?: (Pick<Profile, "display_name" | "role"> & { id: string }) | null;
};

export type SubmissionType = "movie" | "series" | "book" | "author";
export type SubmissionStatus = "pending" | "approved" | "rejected";

export type MovieSubmissionPayload = {
  title: string;
  kind?: MovieKind;
  synopsis?: string | null;
  release_year?: number | null;
  duration_minutes?: number | null;
  age_rating?: string | null;
  youtube_url?: string | null;
  poster_path?: string | null;
  genre_ids?: string[];
};

export type SeriesSubmissionPayload = {
  title: string;
  synopsis?: string | null;
  release_year?: number | null;
  age_rating?: string | null;
  poster_path?: string | null;
  genre_ids?: string[];
};

export type BookSubmissionPayload = {
  title: string;
  synopsis?: string | null;
  author_id?: string | null;
  author_name?: string | null;
  cover_path?: string | null;
  file_path?: string | null;
  format?: "pdf" | "epub";
  pages?: number | null;
  language?: string | null;
  publisher?: string | null;
  published_at?: string | null;
  genre_ids?: string[];
};

export type AuthorSubmissionPayload = {
  name: string;
  bio?: string | null;
  photo_path?: string | null;
};

export type SubmissionPayload =
  | MovieSubmissionPayload
  | SeriesSubmissionPayload
  | BookSubmissionPayload
  | AuthorSubmissionPayload;

export type ContentSubmission = {
  id: string;
  user_id: string;
  content_type: SubmissionType;
  payload: SubmissionPayload;
  status: SubmissionStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?: (Pick<Profile, "display_name" | "role"> & { id: string }) | null;
};

export type WatchHistory = {
  id: string;
  user_id: string;
  content_type: "movie" | "episode";
  content_id: string;
  progress_seconds: number;
  duration_seconds: number;
  title_snapshot: string | null;
  image_snapshot: string | null;
  updated_at: string;
  created_at: string;
};

export type ReadingProgress = {
  id: string;
  user_id: string;
  book_id: string;
  progress: number;
  location: Record<string, unknown> | null;
  updated_at: string;
  created_at: string;
  books?: Pick<Book, "id" | "title" | "slug" | "cover_path" | "format" | "access"> | null;
};
