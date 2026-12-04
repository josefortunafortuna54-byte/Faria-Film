"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDict } from "@/i18n/LocaleProvider";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state";

export function RefreshButton({ label }: { label?: string }) {
  const dict = useDict();
  const router = useRouter();
  return (
    <Button variant="outline" size="sm" onClick={() => router.refresh()}>
      <RefreshCw size={14} aria-hidden="true" />
      {label ?? dict.common.retry}
    </Button>
  );
}

export function AdminErrorState({ description }: { description?: string }) {
  const dict = useDict();
  const router = useRouter();
  return (
    <ErrorState
      title={dict.admin.errorLoad}
      description={description ?? dict.common.errorDescription}
      onRetry={() => router.refresh()}
      retryLabel={dict.common.retry}
    />
  );
}
