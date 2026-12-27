import type { JsonLd } from "@/lib/jsonld";

/**
 * Renderiza structured data (JSON-LD) como `<script>` nativo — ver
 * `node_modules/next/dist/docs/app/guides/json-ld.md`. `<` é escapado para
 * evitar injeção de HTML a partir de strings da BD.
 */
export function JsonLd({ data }: { data: JsonLd | readonly JsonLd[] }) {
  const __html = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html }} />;
}
