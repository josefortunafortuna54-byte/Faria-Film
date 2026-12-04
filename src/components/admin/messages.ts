import type { Dictionary } from "@/i18n/dictionaries";
import type { ActionResult } from "@/lib/actions/admin/types";

/** Converte o resultado de uma server action numa mensagem localizada. */
export function actionMessage(
  result: ActionResult,
  dict: Dictionary,
  conflictMessage?: string,
): string {
  if (result.ok) return "";

  switch (result.code) {
    case "unauthorized":
      return dict.errors.unauthorized;
    case "forbidden":
      return dict.errors.forbidden;
    case "notFound":
      return dict.errors.notFound;
    case "validation":
      return dict.admin.validationError;
    case "conflict":
      return conflictMessage ?? dict.admin.slugTaken;
    case "db":
      return result.error || dict.admin.errorSave;
    default:
      return dict.admin.errorSave;
  }
}
