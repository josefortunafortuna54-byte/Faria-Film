"use client";

import type { Genre } from "@/types/database";
import { useDict } from "@/i18n/LocaleProvider";
import { Checkbox } from "./fields";

export function GenreSelect({
  genres,
  value,
  onChange,
}: {
  genres: Genre[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const dict = useDict();

  function toggle(id: string, checked: boolean) {
    onChange(checked ? [...value, id] : value.filter((genreId) => genreId !== id));
  }

  if (genres.length === 0) {
    return <p className="text-sm text-mist-500">{dict.admin.noRecordsDescription}</p>;
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {genres.map((genre) => (
        <Checkbox
          key={genre.id}
          label={genre.name}
          checked={value.includes(genre.id)}
          onChange={(checked) => toggle(genre.id, checked)}
        />
      ))}
    </div>
  );
}
