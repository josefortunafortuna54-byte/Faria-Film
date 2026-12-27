# O que falta para entregar — checklist para o cliente

> **Projecto:** Cinebooktunnel · **Data:** 21/12/2026 · **Estado do código:** pronto (102/102 testes ✓, lint 0 erros, build 129 rotas sem avisos)
>
> Este ficheiro lista **tudo o que ainda bloqueia a entrega final**, separado por quem deve resolver.
> Secção 1 pode ser enviada tal e qual ao cliente (Fidel Vado) por WhatsApp.

---

## 1. Mensagem pronta para enviar ao cliente

> Bom dia Fidel! O site está quase pronto — testes e build todos a passar. Para fechar a entrega faltam só 6 coisas do seu lado:
>
> 1. **Preços oficiais dos planos Premium** — confirme ou altere (exemplos que estão no site: Mensal 5.000 Kz / Trimestral 12.000 Kz / Mensal 5 USD). Diga o preço final em Kwanza e em USD.
> 2. **Conta Multicaixa/AOA para pagamento** — nome do banco, número da conta e titular (a conta PayPal já está configurada).
> 3. **Morada da empresa** — para aparecer nas páginas legais (Termos/Privacidade) e no checkout.
> 4. **Capa do livro "Fixing Women"** — não encontramos nenhuma versão boa (as imagens do DOCX são fotos pessoais). Precisamos da imagem da capa.
> 5. **Autores de 2 livros** — quem é o autor de *Fixing Women* e de *Let's Have a Baby*? (não queremos chutar errado)
> 6. **Séries** — a secção existe mas está vazia. Ou nos envia os dados (nome, temporadas, episódios, trailer) ou escondemos o separador.
>
> Opcional: se tiver versões novas do pôster de "A Virgem Princesa" (reenvio de 17/12 não chegou ao nosso chat), pode reenviar. E a nota de voz de 16/12 às 22:23 — se tiver instruções importantes, escreva por texto.
>
> Assim que isto chegar, fazemos o lançamento.

---

## 2. Dependem do cliente (bloqueadores)

- [ ] **Preços dos planos Premium** — tabela `plans` com valores de exemplo (seed: 5.000 Kz / 12.000 Kz / 5 USD); confirmar preços oficiais e semear (também editável em admin → Planos)
- [ ] **Conta Multicaixa / AOA** — `src/lib/company.ts` → `paymentAccounts.AOA` vazia (label, número, titular, nota)
- [ ] **Morada da empresa** — `src/lib/company.ts` → `company.address` vazia (necessária nas páginas legais e checkout)
- [ ] **Capa do livro `fixing-women`** — 12/13 capas prontas; esta continua 404 no bucket
- [ ] **Autores por confirmar** — `fixing-women` e `lets-have-a-baby-children-special` com `author_id = null`
- [ ] **Séries** — 0 registos na BD (secção aparece vazia): popular com dados **ou** esconder o separador
- [ ] *Opcional:* pôster novo de "A Virgem Princesa" (reenvio 17/12 fora do chat) e transcrição da nota de voz 16/12 22:23

## 3. Conteúdo incompleto (conforme for o combinado)

- [ ] **5 livros sem ficheiro** — `threesome`, `fixing-women`, `wedding-day`, `marry-virgin-in-your-twenties`, `40-days-nights-prayer-fast-full-moon` (o PDF→DOCX ficou excluído a pedido; se quiserem leitura online, enviar PDFs)
- [ ] **Filmes** — apenas 8, todos gratuitos (0 pagos), sem classificação (rating 0)
- [ ] Revelar aos utilizadores que livros têm leitor completo vs. só amostra (paywall activo por ficheiro em falta)

## 4. Fica do nosso lado (não depende do cliente)

- [x] Definir variáveis de ambiente no **Vercel** — feito 21/12: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_ACCESS_PASSWORD`, `ADMIN_EMAIL`, `NEXT_PUBLIC_SITE_URL=https://cinebooktunnel.com` (Stripe/PayPal/Multicaixa continuam por definir)
- [ ] Confirmar **Redirect URLs / Site URL** do Supabase (`https://cinebooktunnel.com/auth/callback`) no dashboard — Google OAuth já está activado ✓
- [x] **Deploy de produção** — feito 21/12: https://cinebooktunnel.com (200 em `/`, `/pt`, `/en`, filmes, livros, premium, séries, entrar, robots, sitemap; plano «Vez única» e capas próprias confirmados no ar). O domínio antigo `faria-film.vercel.app` deixa de existir como site: 308 permanente para `cinebooktunnel.com` (F1 do plano SEO).
- [ ] Testar de ponta a ponta depois das chaves de pagamento: registo/login Google, checkout (Stripe/PayPal/Multicaixa), webhook, paywall, admin
- [ ] Rever textos legais depois da morada da empresa chegar
- [x] Limpar ficheiros avulsos não rastreados (`i.txt`, `ia.txt`, capturas) — feito 21/12

## 5. Registo de estado (21/12/2026)

- Testes **102/102** ✓ · Lint **0 erros** ✓ · Build **129 rotas, 0 avisos** ✓
- **Deploy de produção no ar**: https://cinebooktunnel.com (projecto Vercel `samas-projects-9fc3c506/faria-film`, CLI autenticado, env vars de produção definidas)
- Pendentes anteriores já fechados: DOCX 40 Days, capa 40 Days, upload Polyglots, cartaz do «A virgem princesa» (comprovativo removido do hero a 21/12), extract WhatsApp cronológico, migrations Stripe/search-indexes, paywall total, capas dos filmes próprias
- DOCX→PDF: **excluído a pedido do utilizador**
