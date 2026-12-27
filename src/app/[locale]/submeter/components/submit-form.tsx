"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import type { Genre, SubmissionType } from "@/types/database";
import { useDict, useLocale } from "@/i18n/LocaleProvider";
import { localePath } from "@/i18n/paths";
import { actionMessage } from "@/components/admin/messages";
import { ImageUploadField } from "@/components/admin/image-upload";
import { FileUploadField } from "@/components/admin/file-upload";
import { GenreSelect } from "@/components/admin/genre-select";
import {
  uploadToSubmissions,
  fileExtension,
} from "@/components/admin/uploads";
import {
  createSubmission,
  withdrawSubmission,
} from "@/lib/actions/submissions";
import { listMySubmissions } from "@/lib/submissions-data";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type TypeKey = Extract<SubmissionType, "movie" | "series" | "book" | "author">;

const types: TypeKey[] = ["movie", "series", "book", "author"];

function typeLabelKey(type: TypeKey) {
  if (type === "series") return "typeSeries" as const;
  if (type === "book") return "typeBook" as const;
  if (type === "author") return "typeAuthor" as const;
  return "typeMovie" as const;
}

type MySubmission = {
  id: string;
  content_type: SubmissionType;
  status: "pending" | "approved" | "rejected";
  payload: Record<string, unknown>;
  review_note: string | null;
  created_at: string;
};

export function SubmitForm({ genres }: { genres: Genre[] }) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  const [type, setType] = useState<TypeKey>("movie");
  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [bio, setBio] = useState("");
  const [year, setYear] = useState("");
  const [duration, setDuration] = useState("");
  const [ageRating, setAgeRating] = useState("");
  const [trailerUrl, setTrailerUrl] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [format, setFormat] = useState<"pdf" | "epub">("pdf");
  const [posterPath, setPosterPath] = useState<string | null>(null);
  const [coverPath, setCoverPath] = useState<string | null>(null);
  const [filePath, setFilePath] = useState<string | null>(null);
  const [genreIds, setGenreIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState<
    Record<number, "yes" | "no">
  >({});
  const [declaration, setDeclaration] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mine, setMine] = useState<MySubmission[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [authState, setAuthState] = useState<
    "loading" | "ready" | "blocked"
  >("loading");

  useEffect(() => {
    const supabase = createClient();
    void (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id);
        } else {
          // Submissão livre: sessão anónima (sem conta).
          const { data, error } = await supabase.auth.signInAnonymously();
          if (error || !data.user) {
            setAuthState("blocked");
            return;
          }
          setUserId(data.user.id);
        }
        await loadMine();
        setAuthState("ready");
      } catch {
        setAuthState("blocked");
      }
    })();
  }, []);

  async function loadMine() {
    try {
      const supabase = createClient();
      const rows = await listMySubmissions(supabase);
      setMine(rows as unknown as MySubmission[]);
    } catch {
      setMine([]);
    }
  }

  function resetFields() {
    setTitle("");
    setName("");
    setSynopsis("");
    setBio("");
    setYear("");
    setDuration("");
    setAgeRating("");
    setTrailerUrl("");
    setAuthorName("");
    setPosterPath(null);
    setCoverPath(null);
    setFilePath(null);
    setGenreIds([]);
    setAnswers({});
    setDeclaration(false);
  }

  async function onWithdraw(id: string) {
    if (!window.confirm(dict.submit.withdrawConfirm)) return;
    const result = await withdrawSubmission(id);
    if (!result.ok) {
      toast.error(actionMessage(result, dict));
      return;
    }
    toast.success(dict.submit.withdrawSuccess);
    await loadMine();
    router.refresh();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (type === "author" && !name.trim()) {
      setError(dict.submit.required);
      return;
    }
    if (type !== "author" && !title.trim()) {
      setError(dict.submit.required);
      return;
    }

    const questionnaire: Record<string, unknown> = {};
    for (let i = 1; i <= dict.submit.questions.length; i++) {
      const answer = answers[i];
      if (!answer) {
        setError(dict.submit.questionnaireRequired);
        return;
      }
      questionnaire[`q${i}`] = answer;
    }
    if (questionnaire.q7 !== "yes" || !declaration) {
      setError(dict.submit.questionnaireRequired);
      return;
    }

    const payload: Record<string, unknown> = { questionnaire };

    if (type === "movie") {
      payload.title = title.trim();
      payload.synopsis = synopsis.trim() || null;
      payload.release_year = year ? Number(year) : null;
      payload.duration_minutes = duration ? Number(duration) : null;
      payload.age_rating = ageRating.trim() || null;
      payload.trailer_url = trailerUrl.trim() || null;
      payload.poster_path = posterPath;
      payload.genre_ids = genreIds;
    } else if (type === "series") {
      payload.title = title.trim();
      payload.synopsis = synopsis.trim() || null;
      payload.release_year = year ? Number(year) : null;
      payload.age_rating = ageRating.trim() || null;
      payload.trailer_url = trailerUrl.trim() || null;
      payload.poster_path = posterPath;
      payload.genre_ids = genreIds;
    } else if (type === "book") {
      payload.title = title.trim();
      payload.synopsis = synopsis.trim() || null;
      payload.author_name = authorName.trim() || null;
      payload.cover_path = coverPath;
      payload.file_path = filePath;
      payload.format = filePath ? format : undefined;
      payload.genre_ids = genreIds;
    } else {
      payload.name = name.trim();
      payload.bio = bio.trim() || null;
      payload.photo_path = posterPath;
    }

    setPending(true);
    try {
      const result = await createSubmission({ content_type: type, payload });
      if (!result.ok) {
        const message = actionMessage(result, dict, dict.submit.error);
        setError(message);
        toast.error(message);
        return;
      }
      setNotice(dict.submit.success);
      toast.success(dict.submit.success);
      resetFields();
      await loadMine();
      router.refresh();
    } catch {
      setError(dict.submit.error);
      toast.error(dict.submit.error);
    } finally {
      setPending(false);
    }
  }

  const needsPoster = type === "movie" || type === "series" || type === "author";

  if (authState === "blocked") {
    return (
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href={localePath(locale, "/entrar")}
          className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-400"
        >
          {dict.submit.loginButton}
        </Link>
        <Link
          href={localePath(locale, "/registar")}
          className="inline-flex h-11 items-center justify-center rounded-xl border border-white/10 bg-ink-800 px-6 text-sm font-semibold text-white transition-colors hover:border-white/30"
        >
          {dict.submit.registerButton}
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-8">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div>
          <Label>{dict.submit.typeLabel}</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {types.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setType(item)}
                aria-pressed={type === item}
                className={
                  type === item
                    ? "rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white"
                    : "rounded-full border border-white/10 bg-ink-800 px-4 py-2 text-sm font-medium text-mist-300 transition-colors hover:text-white"
                }
              >
                {dict.submit[typeLabelKey(item)]}
              </button>
            ))}
          </div>
        </div>

        {type === "author" ? (
          <div>
            <Label htmlFor="name">{dict.submit.nameLabel}</Label>
            <Input
              id="name"
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        ) : (
          <div>
            <Label htmlFor="title">{dict.submit.titleLabel}</Label>
            <Input
              id="title"
              name="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
        )}

        {type === "author" ? (
          <div>
            <Label htmlFor="bio">{dict.submit.bioLabel}</Label>
            <Textarea
              id="bio"
              name="bio"
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
        ) : (
          <div>
            <Label htmlFor="synopsis">{dict.submit.synopsisLabel}</Label>
            <Textarea
              id="synopsis"
              name="synopsis"
              rows={4}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
            />
          </div>
        )}

        {(type === "movie" || type === "series") && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="year">{dict.submit.yearLabel}</Label>
                <Input
                  id="year"
                  name="year"
                  type="number"
                  min={1900}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </div>
              {type === "movie" && (
                <div>
                  <Label htmlFor="duration">{dict.submit.durationLabel}</Label>
                  <Input
                    id="duration"
                    name="duration"
                    type="number"
                    min={1}
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  />
                </div>
              )}
              <div>
                <Label htmlFor="ageRating">{dict.submit.ageRatingLabel}</Label>
                <Input
                  id="ageRating"
                  name="ageRating"
                  value={ageRating}
                  onChange={(e) => setAgeRating(e.target.value)}
                  placeholder="12+"
                />
              </div>
              <div>
                <Label htmlFor="trailer">{dict.submit.trailerLabel}</Label>
                <Input
                  id="trailer"
                  name="trailer"
                  type="url"
                  value={trailerUrl}
                  onChange={(e) => setTrailerUrl(e.target.value)}
                />
              </div>
            </div>
            <p className="text-xs text-mist-500">{dict.submit.trailerNote}</p>
          </>
        )}

        {type === "book" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="authorName">{dict.submit.authorLabel}</Label>
              <Input
                id="authorName"
                name="authorName"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="format">{dict.submit.formatLabel}</Label>
              <select
                id="format"
                name="format"
                value={format}
                onChange={(e) => setFormat(e.target.value as "pdf" | "epub")}
                className="h-11 w-full rounded-xl border border-white/10 bg-ink-800 px-3 text-sm text-white outline-none focus:border-brand-500"
              >
                <option value="pdf">PDF</option>
                <option value="epub">EPUB</option>
              </select>
            </div>
          </div>
        )}

        {needsPoster && (
          <ImageUploadField
            label={dict.submit.posterLabel}
            value={posterPath}
            onChange={setPosterPath}
            upload={async (path, file) => {
              if (!userId) throw new Error("unauthorized");
              return uploadToSubmissions(
                `${userId}/poster-${Date.now()}.${fileExtension(file, "jpg")}`,
                file,
              );
            }}
            buildPath={() => ""}
          />
        )}

        {type === "book" && (
          <FileUploadField
            label={dict.submit.fileLabel}
            value={filePath}
            onChange={setFilePath}
            upload={async (path, file) => {
              if (!userId) throw new Error("unauthorized");
              return uploadToSubmissions(
                `${userId}/book-${Date.now()}.${fileExtension(file, "pdf")}`,
                file,
              );
            }}
            buildPath={() => ""}
          />
        )}

        {type !== "author" && genres.length > 0 && (
          <div>
            <Label>{dict.admin.genres}</Label>
            <div className="mt-2">
              <GenreSelect
                genres={genres}
                value={genreIds}
                onChange={setGenreIds}
              />
            </div>
          </div>
        )}

        <section
          aria-labelledby="questionnaire-title"
          className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-ink-800/40 p-4"
        >
          <div>
            <h2
              id="questionnaire-title"
              className="text-base font-bold text-white"
            >
              {dict.submit.questionnaireTitle}
            </h2>
            <p className="mt-1 text-sm text-mist-500">
              {dict.submit.questionnaireIntro}
            </p>
          </div>
          <ol className="flex flex-col gap-4">
            {dict.submit.questions.map((question, index) => {
              const qn = index + 1;
              return (
                <li key={qn}>
                  <p className="text-sm text-mist-300">
                    <span className="font-semibold text-white">{qn}.</span>{" "}
                    {question}
                  </p>
                  <div className="mt-2 flex gap-6">
                    {(["yes", "no"] as const).map((value) => (
                      <label
                        key={value}
                        className="flex cursor-pointer items-center gap-2 text-sm font-medium text-white"
                      >
                        <input
                          type="radio"
                          name={`questionnaire-q${qn}`}
                          checked={answers[qn] === value}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [qn]: value }))
                          }
                          className="size-4 accent-brand-500"
                        />
                        {value === "yes"
                          ? dict.submit.yes
                          : dict.submit.no}
                      </label>
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="border-t border-white/10 pt-4">
            <h3 className="text-sm font-bold text-white">
              {dict.submit.declarationLabel}
            </h3>
            <p className="mt-1 text-sm text-mist-500">
              {dict.submit.declaration}
            </p>
            <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm font-medium text-white">
              <input
                type="checkbox"
                checked={declaration}
                onChange={(e) => setDeclaration(e.target.checked)}
                className="mt-0.5 size-4 accent-brand-500"
              />
              {dict.submit.declarationLabel}
            </label>
          </div>
        </section>

        {error && (
          <p role="alert" className="text-sm text-brand-400">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm text-success-400">
            {notice}
          </p>
        )}

        <Button type="submit" disabled={pending} className="self-start">
          {pending ? (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={16} aria-hidden="true" />
          )}
          {pending ? dict.common.loading : dict.submit.send}
        </Button>
      </form>

      <section aria-label={dict.submit.mySubmissions}>
        <h2 className="mb-3 text-lg font-bold text-white">
          {dict.submit.mySubmissions}
        </h2>
        {mine.length === 0 ? (
          <p className="text-sm text-mist-500">{dict.submit.empty}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {mine.map((row) => {
              const payload = row.payload ?? {};
              const label = String(payload.title ?? payload.name ?? "—");
              const statusLabels = {
                pending: dict.admin.statePending,
                approved: dict.admin.stateApproved,
                rejected: dict.admin.stateRejected,
              };
              const tone =
                row.status === "approved"
                  ? "success"
                  : row.status === "rejected"
                    ? "danger"
                    : "warning";
              return (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-ink-800/60 px-4 py-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {label}
                    </span>
                    <span className="text-xs text-mist-500">
                      {dict.admin[typeLabelKey(row.content_type as TypeKey)]} ·{" "}
                      {formatDate(row.created_at, locale)}
                      {row.status === "rejected" && row.review_note
                        ? ` · ${dict.submit.reviewNote}: ${row.review_note}`
                        : ""}
                    </span>
                  </span>
                  <Badge tone={tone}>{statusLabels[row.status]}</Badge>
                  {row.status !== "approved" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onWithdraw(row.id)}
                    >
                      {dict.submit.withdraw}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
