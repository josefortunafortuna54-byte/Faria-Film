"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { ErrorState } from "@/components/ui/state";

export default function LocaleError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const dict = useDict();
  const locale = useLocale();

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <ErrorState
        title={dict.common.error}
        description={dict.common.errorDescription}
        onRetry={retry}
        retryLabel={dict.common.retry}
      />
      <div className="mt-4 text-center">
        <Link
          href={localePath(locale, "/")}
          className="text-sm text-mist-400 underline transition-colors hover:text-white"
        >
          {dict.nav.home}
        </Link>
      </div>
    </div>
  );
}
