import type { Locale } from "./config";

export type ContentFields = {
  title?: string;
  synopsis?: string;
};

export type ContentTranslations = Record<
  string,
  Partial<Record<Locale, ContentFields>>
>;

export type LocalizableContent = {
  slug: string;
  title: string;
  synopsis?: string | null;
};

/**
 * Traduções de conteúdo do catálogo (títulos e sinopses) guardadas em código.
 * A BD continua a ser a fonte do conteúdo original (fallback).
 */
export const contentTranslations: ContentTranslations = {
  // -------------------------------------------------------------------------
  // Filmes (original em português → en/es/fr)
  // -------------------------------------------------------------------------
  "a-virgem-princesa-africana": {
    en: {
      title: "The Virgin African Princess and the Most Romantic Man in the World",
      synopsis:
        "The Virgin African Princess and the Most Romantic Man in the World. Inspired by the biblical story of Queen Esther, the film follows Princess Osanda, who leaves the comfort and protection of her kingdom to experience life in the outside world. On her journey she reaches a bustling city, where she crosses paths with a man known as the most romantic man in the world. Based on the book «The Marriage of the Most Romantic Man Who Ever Existed and the African Bantu Princess and the Peasant». Starring Valdemiro de Faria, Tiago Costa, Sara Valente and many others. Available with kimbundu subtitles.",
    },
    es: {
      title: "La virgen princesa africana y el hombre más romántico del mundo",
      synopsis:
        "La virgen princesa africana y el hombre más romántico del mundo. Inspirada en la historia bíblica de la reina Ester, la película sigue a la princesa Osanda, quien deja el confort y la protección de su reino para vivir la vida en el mundo exterior. En su trayecto llega a una ciudad bulliciosa, donde cruza el camino de un hombre conocido como el más romántico del mundo. Basado en el libro «La boda del hombre más romántico que jamás existió y la princesa bantú africana y el campesino». Con Valdemiro de Faria, Tiago Costa, Sara Valente y muchos otros. Disponible con subtítulos en kimbundu.",
    },
    fr: {
      title: "La vierge princesse africaine et l'homme le plus romantique du monde",
      synopsis:
        "La vierge princesse africaine et l'homme le plus romantique du monde. Inspirée de l'histoire biblique de la reine Esther, le film suit la princesse Osanda, qui quitte le confort et la protection de son royaume pour vivre dans le monde extérieur. Dans sa traversée, elle arrive dans une ville animée où elle croise un homme connu comme l'homme le plus romantique du monde. Adapté du livre « Le mariage de l'homme le plus romantique qui ait jamais existé et la princesse bantoue africaine et le paysan ». Avec Valdemiro de Faria, Tiago Costa, Sara Valente et bien d'autres. Disponible avec des sous-titres en kimbundu.",
    },
  },
  "top-mais-queridos-semba-campeonato-oracao": {
    en: {
      title: "Top of the Most Beloved Semba and Prayer Championship",
      synopsis:
        "Top of the most beloved semba and Prayer Championship (Turma dos bonecos).",
    },
    es: {
      title: "Top de los más queridos de semba y Campeonato de oración",
      synopsis:
        "Top de los más queridos de semba y Campeonato de oración (Turma dos bonecos).",
    },
    fr: {
      title: "Top des plus aimés de semba et Championnat de prière",
      synopsis:
        "Top des plus aimés de semba et Championnat de prière (Turma dos bonecos).",
    },
  },
  "geracao-oracao-a-zungueira-maweza": {
    en: {
      title: "Prayer Generation: The Maweza Higgler",
      synopsis:
        "Prayer Generation film «A Zungueira Maweza» (Turma dos bonecos — the little dolls of school 4).",
    },
    es: {
      title: "Generación de Oración: La Zungueira Maweza",
      synopsis:
        "Película Generación de Oración «A Zungueira Maweza» (Turma dos bonecos — las muñequitas de la escuela 4).",
    },
    fr: {
      title: "Génération de Prière : La Zungueira Maweza",
      synopsis:
        "Film Génération de Prière «A Zungueira Maweza» (Turma dos bonecos — les poupées de l'école 4).",
    },
  },
  "romance-na-sanzala": {
    en: {
      title: "Romance in the Sanzala",
      synopsis:
        "Kimbundu film «Romance in the Sanzala» (Turma dos bonecos, MC Boneco, Brinquedo Yetu).",
    },
    es: {
      title: "Romance en la sanzala",
      synopsis:
        "Película en kimbundu «Romance en la sanzala» (Turma dos bonecos, MC Boneco, Brinquedo Yetu).",
    },
    fr: {
      title: "Romance dans la sanzala",
      synopsis:
        "Film en kimbundu «Romance dans la sanzala» (Turma dos bonecos, MC Boneco, Brinquedo Yetu).",
    },
  },
  "filme-angola-completo": {
    en: {
      title: "Angola Film (Full)",
      synopsis: "Full Angola film — Turma dos bonecos.",
    },
    es: {
      title: "Película Angola (Completa)",
      synopsis: "Película Angola completa — Turma dos bonecos.",
    },
    fr: {
      title: "Film Angola (Complet)",
      synopsis: "Film Angola complet — Turma dos bonecos.",
    },
  },
  "somos-todos-criancas-para-sempre": {
    en: {
      title: "We Are All Children Forever",
      synopsis:
        "Film «We Are All Children Forever» (Turma dos bonecos / mona ya yesu).",
    },
    es: {
      title: "Somos todos niños para siempre",
      synopsis:
        "Película «Somos todos niños para siempre» (Turma dos bonecos / mona ya yesu).",
    },
    fr: {
      title: "Nous sommes tous des enfants pour toujours",
      synopsis:
        "Film «Nous sommes tous des enfants pour toujours» (Turma dos bonecos / mona ya yesu).",
    },
  },
  "caravana-da-alegria": {
    en: {
      title: "Caravan of Joy — Dance for Jesus, I Want to Be a Child Again",
      synopsis:
        "Video sent in the chat (12:39) with the original title «new trailer — caravan of joy, dance for Jesus, I want to be a child again». First video shared of the project.",
    },
    es: {
      title: "Caravana de la Alegría — Baila para Jesús, Quiero Ser Niño Otra Vez",
      synopsis:
        "Vídeo enviado en la conversación (12:39) con el título original «nuevo tráiler — caravana de la alegría, baila para Jesús, quiero ser niño otra vez». Primer vídeo compartido del proyecto.",
    },
    fr: {
      title: "Caravane de la Joie — Danse pour Jésus, Je Veux Être Enfant Encore",
      synopsis:
        "Vidéo envoyée dans la conversation (12:39) avec le titre original «nouvelle bande-annonce — caravane de la joie, danse pour Jésus, je veux être enfant encore». Première vidéo partagée du projet.",
    },
  },
  "um-filme-final-edits-1": {
    en: {
      title: "A Film — Final Edits 1 (Portuguese)",
      synopsis:
        "«A Video Film Final Edits 1 — Portuguese, final delivery». Video shared in the chat (17:19).",
    },
    es: {
      title: "Una Película — Final Edits 1 (Portugués)",
      synopsis:
        "«Una película de vídeo Final Edits 1 — Portugués, entrega final». Vídeo compartido en la conversación (17:19).",
    },
    fr: {
      title: "Un Film — Final Edits 1 (Portugais)",
      synopsis:
        "«Un film vidéo Final Edits 1 — Portugais, livraison finale». Vidéo partagée dans la conversation (17:19).",
    },
  },

  // -------------------------------------------------------------------------
  // Livros (original em inglês → pt/es/fr nos títulos; sinopse em português → en/es/fr)
  // -------------------------------------------------------------------------
  "polyglots-bible-study-book-of-mark": {
    pt: {
      title: "Estudo Bíblico do Poliglota — Livro de Marcos (20 Idiomas)",
    },
    es: {
      title: "Estudio Bíblico Políglota — Libro de Marcos (20 Idiomas)",
      synopsis:
        "Estudio bíblico políglota — libro de Marcos («libro 12»). Recopilación del Evangelio de Marcos en 20 idiomas para viajeros, políglotas y evangelistas; también útil para la traducción. Idiomas: inglés, kimbundu, africano, francés, árabe, portugués, malayo, filipino, urdu, catalán, japonés, croata, hebreo, alemán, español, guyaratí, oriya (odisha), ruso, latín e indonesio. Archivo: polyglots bible study book of mark_A d i Ixi yetu Mandume_v1_7.4.2023.pdf (PDF 13 MB, 2023-04-07). Compra: https://www.amazon.ae/Polyglots-bible-study-book-mark/dp/9357049843",
    },
    en: {
      synopsis:
        "Polyglot Bible study — Book of Mark («book 12»). A collection of the Gospel of Mark in 20 languages for travelers, polyglots and evangelists; also useful for translation. Languages: English, Kimbundu, Afrikaans, French, Arabic, Portuguese, Malay, Filipino, Urdu, Catalan, Japanese, Croatian, Hebrew, German, Spanish, Gujarati, Oriya (Odia), Russian, Latin and Indonesian. File: polyglots bible study book of mark_A d i Ixi yetu Mandume_v1_7.4.2023.pdf (PDF 13 MB, 2023-04-07). Buy: https://www.amazon.ae/Polyglots-bible-study-book-mark/dp/9357049843",
    },
    fr: {
      title: "Étude Biblique Polyglotte — Livre de Marc (20 Langues)",
      synopsis:
        "Étude biblique polyglotte — livre de Marc (« livre 12 »). Recueil de l'Évangile de Marc en 20 langues pour les voyageurs, les polyglottes et les évangélistes ; utile aussi pour la traduction. Langues : anglais, kimbundu, afrikaans, français, arabe, portugais, malais, filipinois, ourdou, catalan, japonais, croate, hébreu, allemand, espagnol, goudjarati, oriya (odisha), russe, latin et indonésien. Fichier : polyglots bible study book of mark_A d i Ixi yetu Mandume_v1_7.4.2023.pdf (PDF 13 Mo, 2023-04-07). Achat : https://www.amazon.ae/Polyglots-bible-study-book-mark/dp/9357049843",
    },
  },
  "40-days-nights-prayer-fast-full-moon": {
    pt: {
      title:
        "Jejum e Oração de 40 Dias e Noites com Início na Lua Cheia: Libertação e Milagres em uma Nova Dimensão",
    },
    es: {
      title:
        "Ayuno y Oración de 40 Días y Noches con Inicio en la Luna Llena: Liberación y Milagros en una Nueva Dimensión",
      synopsis:
        "Ayuno y Oración de 40 Días y Noches con Inicio en la Luna Llena: Liberación y Milagros en una Nueva Dimensión («libro 13»). Explora el poder de la oración y el ayuno en un período sagrado de cuarenta días que comienza en la luna llena, considerada un portal espiritual de transformación — alineación divina para liberación, avances y milagres. 6 idiomas: árabe, hindi, ruso, alemán, portugués e inglés. Autor indicado en la conversación: Faria F. Yeshua Nzambi. Archivo DOCX (a convertir a PDF). Compra: https://www.amazon.com/dp/9371391421",
    },
    en: {
      synopsis:
        "40 Days and Nights Prayer Fast Starting at the Full Moon: Deliverance and Miracles in a New Dimension («book 13»). Explores the power of prayer and fasting in a sacred forty-day period that begins at the full moon, seen as a spiritual portal of transformation — divine alignment for deliverance, breakthroughs and miracles. 6 languages: Arabic, Hindi, Russian, German, Portuguese and English. Author noted in the conversation: Faria F. Yeshua Nzambi. DOCX file (to convert to PDF). Buy: https://www.amazon.com/dp/9371391421",
    },
    fr: {
      title:
        "Jeûne et Prière de 40 Jours et Nuits débutant à la Pleine Lune : Délivrance et Miracles en une Nouvelle Dimension",
      synopsis:
        "Jeûne et Prière de 40 Jours et Nuits débutant à la Pleine Lune : Délivrance et Miracles en une Nouvelle Dimension (« livre 13 »). Explore le pouvoir de la prière et du jeûne durant une période sacrée de quarante jours qui commence à la pleine lune, considérée comme un portail spirituel de transformation — alignement divin pour la délivrance, les avancées et les miracles. 6 langues : arabe, hindi, russe, allemand, portugais et anglais. Auteur indiqué dans la conversation : Faria F. Yeshua Nzambi. Fichier DOCX (à convertir en PDF). Achat : https://www.amazon.com/dp/9371391421",
    },
  },
  "wedding-day-of-the-most-romantic-man": {
    pt: {
      title:
        "O Dia de Casamento do Homem Mais Romântico que Já Existiu (Edição Multilingue)",
    },
    es: {
      title:
        "El Día de Boda del Hombre Más Romántico que Jamás Existió (Edición Multilingüe)",
      synopsis:
        "«La copia de la obra maestra está a la venta por 55 millones de dólares, convirtiéndola en el libro más caro de la historia; puedes conseguirlo aquí casi gratis, otro clásico superventas, como Dios, creador del amor, permitió aquí historias de romance desde John Kennedy hasta místicas de amor entre Gigantes.» 256 páginas, multilingüe, Blue Rose Publishers (2022-06-24), ISBN 978-9354725333. Autores: Faria F. Valdemiro y A.D.I. Conversation Books. Libro indicado en la conversación como «libro 5». Archivo DOCX (a convertir a PDF). Compra: https://www.amazon.com/dp/9354725333",
    },
    en: {
      synopsis:
        "«The masterpiece copy is on sale for 55 million dollars making it the most expensive book ever, you can get it here almost for free, another bestseller classic, as God the creator of love allowed in here stories of romance from John Kennedy to mystical ones of love between Giants.» 256 pages, multilingual, Blue Rose Publishers (2022-06-24), ISBN 978-9354725333. Authors: Faria F. Valdemiro and A.D.I. Conversation Books. Book noted in the conversation as «book 5». DOCX file (to convert to PDF). Buy: https://www.amazon.com/dp/9354725333",
    },
    fr: {
      title:
        "Le Jour de Mariage de l'Homme le Plus Romantique qui Ait Jamais Existé (Édition Multilingue)",
      synopsis:
        "« L'exemplaire du chef-d'œuvre est en vente pour 55 millions de dollars, ce qui en fait le livre le plus cher jamais publié ; vous pouvez l'obtenir ici presque gratuitement, un autre classique du best-seller, comme Dieu, créateur de l'amour, a permis ici des histoires de romance de John Kennedy à des histoires mystiques d'amour entre géants. » 256 pages, multilingue, Blue Rose Publishers (2022-06-24), ISBN 978-9354725333. Auteurs : Faria F. Valdemiro et A.D.I. Conversation Books. Livre indiqué dans la conversation comme « livre 5 ». Fichier DOCX (à convertir en PDF). Achat : https://www.amazon.com/dp/9354725333",
    },
  },
  "last-virgin-of-the-world": {
    pt: {
      title: "A Última Virgem do Mundo (O Namoro Não Existe)",
    },
    es: {
      title: "La Última Virgen del Mundo (Las Citas No Existen)",
      synopsis:
        "«La última virgen del mundo» / «La dernière vierge du monde». Un libro que defiende la abstinencia sexual hasta el matrimonio, aborda las implicaciones espirituales del sexo prematrimonial y muestra que el concepto de citas (dating) no existe en la Biblia. 308 páginas, inglés, Blue Rose Publishers (2020-10-16), ISBN 978-9390396030. Autor: A.D.I. Books. Ediciones en español y francés (archivo DOCX alternativo en la carpeta del libro). Libro indicado en la conversación como «libro 6». Compra: https://www.amazon.co.uk/Last-Virgin-World-D-I/dp/9390396034",
    },
    en: {
      synopsis:
        "«La última virgen del mundo» / «La dernière vierge du monde». A book that defends sexual abstinence until marriage, addresses the spiritual implications of premarital sex and shows that the concept of dating does not exist in the Bible. 308 pages, English, Blue Rose Publishers (2020-10-16), ISBN 978-9390396030. Author: A.D.I. Books. Spanish and French editions (alternative DOCX file in the book folder). Book noted in the conversation as «book 6». Buy: https://www.amazon.co.uk/Last-Virgin-World-D-I/dp/9390396034",
    },
    fr: {
      title: "La Dernière Vierge du Monde (Le Rendez-vous Amoureux N'Existe Pas)",
      synopsis:
        "«La última virgen del mundo» / «La dernière vierge du monde». Un livre qui défend l'abstinence sexuelle jusqu'au mariage, aborde les implications spirituelles du sexe prénuptial et montre que le concept de «dating» n'existe pas dans la Bible. 308 pages, anglais, Blue Rose Publishers (2020-10-16), ISBN 978-9390396030. Auteur : A.D.I. Books. Éditions en espagnol et en français (fichier DOCX alternatif dans le dossier du livre). Livre indiqué dans la conversation comme « livre 6 ». Achat : https://www.amazon.co.uk/Last-Virgin-World-D-I/dp/9390396034",
    },
  },
  "marry-virgin-in-your-twenties": {
    pt: {
      title: "Case-se Virgem aos 20 Anos, Tenha Filhos — Árvore Sagrada da Família",
    },
    es: {
      title: "Cásese Virgen a los 20 Años, Tenga Hijos — Árbol Sagrado de la Familia",
      synopsis:
        "«Cásese virgen a los 20 años, tenga hijos» — «El sexo prematrimonial se considera un acto pecaminoso e impuro, mientras que la santidad de la virginidad a menudo se ve como un compromiso sagrado… explora la importancia espiritual de la pureza y los beneficios de seguir un camino de vida moral y recta.» 240 páginas, inglés, Blue Rose Publishers (2025-11-04), ISBN 978-9371398244. Autor: Yeshua Nzambi. 4 idiomas: portugués, inglés, francés y español. Libro indicado en la conversación como «libro 7». Sin archivo en la conversación. Compra: https://www.amazon.com.br/dp/9371398248",
    },
    en: {
      synopsis:
        "«Marry a virgin at 20, have children» — «Premarital sex is considered a sinful and unholy act, while the sanctity of virginity is often seen as a sacred commitment… explores the spiritual importance of purity and the benefits of following a path of moral and righteous living.» 240 pages, English, Blue Rose Publishers (2025-11-04), ISBN 978-9371398244. Author: Yeshua Nzambi. 4 languages: Portuguese, English, French and Spanish. Book noted in the conversation as «book 7». No file in the conversation. Buy: https://www.amazon.com.br/dp/9371398248",
    },
    fr: {
      title:
        "Épousez Vierge à 20 Ans, Ayez des Enfants — Arbre Sacré de la Famille",
      synopsis:
        "«Épousez vierge à 20 ans, ayez des enfants» — «Le sexe prénuptial est considéré comme un acte pécheur et impur, tandis que la sainteté de la virginité est souvent vue comme un engagement sacré… explore l'importance spirituelle de la pureté et les bienfaits d'un chemin de vie moral et juste.» 240 pages, anglais, Blue Rose Publishers (2025-11-04), ISBN 978-9371398244. Auteur : Yeshua Nzambi. 4 langues : portugais, anglais, français et espagnol. Livre indiqué dans la conversation comme « livre 7 ». Sans fichier dans la conversation. Achat : https://www.amazon.com.br/dp/9371398248",
    },
  },
  "learn-abc-countries-and-bible-sentences": {
    pt: {
      title:
        "Aprenda o Alfabeto com Nomes de Países e Frases Bíblicas para Crianças Inteligentes",
    },
    es: {
      title:
        "Aprenda el Alfabeto con Nombres de Países y Frases Bíblicas para Niños Inteligentes",
      synopsis:
        "Título en portugués: «Aprenda el alfabeto con nombres de países y frases bíblicas, para niños inteligentes». Escrito por Faria F. Valdemiro e Ixi Yetu Mandume en varias lenguas: kimbundu, inglés, español, suajili, holandés, portugués, árabe, hindi, alemán, ruso, japonés, chino e italiano (12 idiomas dentro). 104 páginas, Blue Rose Publishers (2023-11-09), ISBN 978-9357410076. Libro indicado en la conversación como «libro 9». Compra: https://www.amazon.com/dp/9357410074",
    },
    en: {
      synopsis:
        "Portuguese title: «Learn the alphabet with names of countries and Bible sentences, for smart children». Written by Faria F. Valdemiro and Ixi Yetu Mandume in several languages: Kimbundu, English, Spanish, Swahili, Dutch, Portuguese, Arabic, Hindi, German, Russian, Japanese, Chinese and Italian (12 languages inside). 104 pages, Blue Rose Publishers (2023-11-09), ISBN 978-9357410076. Book noted in the conversation as «book 9». Buy: https://www.amazon.com/dp/9357410074",
    },
    fr: {
      title:
        "Apprenez l'Alphabet avec des Noms de Pays et des Phrases Bibliques pour Enfants Intelligents",
      synopsis:
        "Titre en portugais : «Apprenez l'alphabet avec des noms de pays et des phrases bibliques, pour enfants intelligents». Écrit par Faria F. Valdemiro et Ixi Yetu Mandume en plusieurs langues : kimbundu, anglais, espagnol, swahili, néerlandais, portugais, arabe, hindi, allemand, russe, japonais, chinois et italien (12 langues à l'intérieur). 104 pages, Blue Rose Publishers (2023-11-09), ISBN 978-9357410076. Livre indiqué dans la conversation comme « livre 9 ». Achat : https://www.amazon.com/dp/9357410074",
    },
  },
  "fixing-women": {
    pt: {
      title: "Consertando as Mulheres (Parte 1)",
    },
    es: {
      title: "Arreglando a las Mujeres (Parte 1)",
      synopsis:
        "«El valor de 1 hombre rico frente a 20 mujeres solteras, carrera, dinero o amor tradicional. Incluye 20 oraciones y una historia de amor. Las mujeres no son hombres, los hombres no son mujeres (parte 1) — Arreglando corazones rotos con una historia de amor, oraciones de mujeres y de hombres.» Enviado en la conversación como «libro 4 — Relación a 3». En portugués e inglés. Archivo DOCX (a convertir a PDF). Autor por confirmar.",
    },
    en: {
      synopsis:
        "«The worth of 1 rich man to 20 single women, career, money or traditional love. Includes 20 prayers and a love story. Women are not men, men are not women (part 1) — Fixing broken hearts with a love story, women, and men's prayers.» Sent in the conversation as «book 4 — Relationship of 3». In Portuguese and English. DOCX file (to convert to PDF). Author to be confirmed.",
    },
    fr: {
      title: "Réparer les Femmes (Partie 1)",
      synopsis:
        "«La valeur d'un homme riche face à 20 femmes célibataires, carrière, argent ou amour traditionnel. Inclut 20 prières et une histoire d'amour. Les femmes ne sont pas des hommes, les hommes ne sont pas des femmes (partie 1) — Réparer les cœurs brisés avec une histoire d'amour, les prières des femmes et des hommes.» Envoyé dans la conversation comme « livre 4 — Relation à 3 ». En portugais et en anglais. Fichier DOCX (à convertir en PDF). Auteur à confirmer.",
    },
  },
  "threesome-god-husband-and-wife": {
    pt: {
      title: "Ménage: Deus, Marido e Mulher — Amor Acima de Carreira e Dinheiro",
    },
    es: {
      title: "Trío: Dios, Esposo y Esposa — Amor Sobre la Carrera y el Dinero",
      synopsis:
        "El libro aborda relaciones de pareja y consejos para una vida de oración en el hogar, incluyendo oraciones y una historia de romance. También publicado como «Threesome: God Wife and Husband» y «Relación a Tres — Dios, Esposo y Esposa: amor sobre la carrera y el dinero». Bilingüe: portugués e inglés. Autores: Faria F. Valdemiro y Yeshua Nzambi. Compra: https://blueroseone.com/store/product/threesome-god-wife-and-husband-rosl7",
    },
    en: {
      synopsis:
        "The book addresses relationships between couples and advice for a prayer life at home, including prayers and a romance story. Also published as «Threesome: God Wife and Husband» and «Relationship of Three — God, Husband and Wife: love above career and money». Bilingual: Portuguese and English. Authors: Faria F. Valdemiro and Yeshua Nzambi. Buy: https://blueroseone.com/store/product/threesome-god-wife-and-husband-rosl7",
    },
    fr: {
      title: "Trio : Dieu, Mari et Femme — l'Amour au-Dessus de la Carrière et de l'Argent",
      synopsis:
        "Le livre aborde les relations de couple et des conseils pour une vie de prière au foyer, incluant des prières et une histoire d'amour. Aussi publié sous «Threesome: God Wife and Husband» et «Relation à Trois — Dieu, Mari et Femme : l'amour au-dessus de la carrière et de l'argent». Bilingue : portugais et anglais. Auteurs : Faria F. Valdemiro et Yeshua Nzambi. Achat : https://blueroseone.com/store/product/threesome-god-wife-and-husband-rosl7",
    },
  },
  "god-against-mankind-against-machine": {
    pt: {
      title: "Deus Contra a Humanidade Contra a Máquina (Mungu Dhidi Ya Wanadamu / God on Trial)",
    },
    es: {
      title: "Dios Contra la Humanidad Contra la Máquina (Mungu Dhidi Ya Wanadamu / God on Trial)",
      synopsis:
        "Contraste causa-efecto entre la tecnología y la fe en Jesús, y el equilibrio de poderes. Títulos alternativos: Mungu Dhidi Ya Wanadamu, God on Trial. De African Dream Ideas (A.D.I.), en inglés y suajili — «on the edge writer of many classics and best sellers, introspective writing for the brilliant mind». 140 páginas, Blue Rose Publishers (2024), ISBN 978-9357410335. Compra: https://www.amazon.sg/Against-Mankind-Mungu-Dhidi-Wanadamu/dp/9357410333",
    },
    en: {
      synopsis:
        "Cause-and-effect contrast between technology and faith in Jesus, and the balance of powers. Alternative titles: Mungu Dhidi Ya Wanadamu, God on Trial. From African Dream Ideas (A.D.I.), in English and Swahili — «on the edge writer of many classics and best sellers, introspective writing for the brilliant mind». 140 pages, Blue Rose Publishers (2024), ISBN 978-9357410335. Buy: https://www.amazon.sg/Against-Mankind-Mungu-Dhidi-Wanadamu/dp/9357410333",
    },
    fr: {
      title: "Dieu Contre l'Humanité Contre la Machine (Mungu Dhidi Ya Wanadamu / God on Trial)",
      synopsis:
        "Contraste de cause à effet entre la technologie et la foi en Jésus, et l'équilibre des pouvoirs. Titres alternatifs : Mungu Dhidi Ya Wanadamu, God on Trial. De African Dream Ideas (A.D.I.), en anglais et en swahili — «on the edge writer of many classics and best sellers, introspective writing for the brilliant mind». 140 pages, Blue Rose Publishers (2024), ISBN 978-9357410335. Achat : https://www.amazon.sg/Against-Mankind-Mungu-Dhidi-Wanadamu/dp/9357410333",
    },
  },
  "osanda-a-princesa-bantu-africana": {
    pt: {
      title: "Osanda: A Princesa Bantu Africana e o Camponês",
    },
    es: {
      title: "Osanda: La Princesa Bantú Africana y el Campesino",
      synopsis:
        "«Osanda: La Princesa Bantú Africana y el Campesino» es un cuento bellamente escrito sobre amor, humildad y destino. Ambientado en un reino africano de fuerte dimensión espiritual, la historia sigue a la princesa Mpenda Osanda, una noble, sabia y compasiva que decide vivir entre los aldeanos disfrazada. A medida que crece en gracia y coraje, encuentra a un poeta mendigo con un corazón tan noble como el suyo. Un viaje de fe, autodescubrimiento y romance inesperado se despliega en una narrativa lírica, rica en elementos culturales y fundamentada en valores cristianos. Autores: Yeshua Nzambi y Faria F. Valdemiro. Libro infantil indicado en la conversación como «libro 8», con 5 idiomas en el mismo ejemplar (inglés, portugués, lingala, umbundu…). 140 páginas, Blue Rose Publishers (2025-07-18), ISBN 978-9370185098. Compra: https://www.amazon.com.br/dp/9370185097",
    },
    en: {
      synopsis:
        "«Osanda: The African Bantu Princess and the Peasant» is a beautifully written tale about love, humility and destiny. Set in an African kingdom with a strong spiritual dimension, the story follows Princess Mpenda Osanda, a noble, wise and compassionate woman who decides to live among the villagers in disguise. As she grows in grace and courage, she meets a beggar poet with a heart as noble as hers. A journey of faith, self-discovery and unexpected romance unfolds through a lyrical narrative, rich in cultural elements and grounded in Christian values. Authors: Yeshua Nzambi and Faria F. Valdemiro. Children's book noted in the conversation as «book 8», with 5 languages in the same copy (English, Portuguese, Lingala, Umbundu…). 140 pages, Blue Rose Publishers (2025-07-18), ISBN 978-9370185098. Buy: https://www.amazon.com.br/dp/9370185097",
    },
    fr: {
      title: "Osanda : La Princesse Bantoue Africaine et le Paysan",
      synopsis:
        "«Osanda : La Princesse Bantoue Africaine et le Paysan» est un conte magnifiquement écrit sur l'amour, l'humilité et le destin. Dans un royaume africain à forte dimension spirituelle, l'histoire suit la princesse Mpenda Osanda, une noble, sage et compatissante qui décide de vivre parmi les villageois déguisée. Alors qu'elle grandit en grâce et en courage, elle rencontre un poète mendiant au cœur aussi noble que le sien. Un voyage de foi, de découverte de soi et de romance inattendue se déploie à travers un récit lyrique, riche en éléments culturels et fondé sur des valeurs chrétiennes. Auteurs : Yeshua Nzambi et Faria F. Valdemiro. Livre pour enfants indiqué dans la conversation comme « livre 8 », avec 5 langues dans le même exemplaire (anglais, portugais, lingala, umbundu…). 140 pages, Blue Rose Publishers (2025-07-18), ISBN 978-9370185098. Achat : https://www.amazon.com.br/dp/9370185097",
    },
  },
  "jesus-manual-of-life-family-unite": {
    pt: {
      title: "Jesus: Manual de Vida — Família Unida",
    },
    es: {
      title: "Jesús: Manual de Vida — Familia Unida",
      synopsis:
        "«Jesús: Manual de Vida — Familia Unida» (también «Gesù manuale di vita famiglia unita» / «Manual de vida de Jesús: Familia unida»). Obra de Yeshua Nzambi con Faria F. Valdemiro, publicada por Blue Rose Publishers el 2025-05-01 (430 páginas, ISBN-13: 978-9370187375). Enfoque práctico para los desafíos del día a día — emocionales, espirituales, psicológicos y materiales — escrito de forma accesible, incluso para lectores que no siguen una religión. 4 idiomas: inglés, portugués, italiano y español. Libro indicado en la conversación como «libro 11». Compra: https://www.abebooks.com/Jesus-Manual-Life--Family-Unite-Ges%C3%B9/32344930019/bd",
    },
    en: {
      synopsis:
        "«Jesus: Manual of Life — Family Unite» (also «Gesù manuale di vita famiglia unita» / «Manual de vida de Jesús: Familia unida»). Work by Yeshua Nzambi with Faria F. Valdemiro, published by Blue Rose Publishers on 2025-05-01 (430 pages, ISBN-13: 978-9370187375). A practical approach to everyday challenges — emotional, spiritual, psychological and material — written in an accessible way, even for readers who do not follow a religion. 4 languages: English, Portuguese, Italian and Spanish. Book noted in the conversation as «book 11». Buy: https://www.abebooks.com/Jesus-Manual-Life--Family-Unite-Ges%C3%B9/32344930019/bd",
    },
    fr: {
      title: "Jésus : Manuel de Vie — Famille Unie",
      synopsis:
        "«Jésus : Manuel de Vie — Famille Unie» (aussi «Gesù manuale di vita famiglia unita» / «Manual de vida de Jesús: Familia unida»). Œuvre de Yeshua Nzambi avec Faria F. Valdemiro, publiée par Blue Rose Publishers le 2025-05-01 (430 pages, ISBN-13 : 978-9370187375). Approche pratique des défis du quotidien — émotionnels, spirituels, psychologiques et matériels — rédigée de façon accessible, même pour les lecteurs qui ne suivent pas une religion. 4 langues : anglais, portugais, italien et espagnol. Livre indiqué dans la conversation comme « livre 11 ». Achat : https://www.abebooks.com/Jesus-Manual-Life--Family-Unite-Ges%C3%B9/32344930019/bd",
    },
  },
  "lets-have-a-baby-children-special": {
    pt: {
      title: "Vamos Ter um Bebé — Especial Crianças",
    },
    es: {
      title: "Tengamos un Bebé — Especial Niños",
      synopsis:
        "Novela sobre un padre que deja un diario para el hijo que nacerá en su ausencia («let's make a baby — father and mother's day diary from the womb»). 3 idiomas: inglés, portugués y francés. Libro indicado en la conversación como «libro 10». Archivo PDF disponible. Autor por confirmar.",
    },
    en: {
      synopsis:
        "Novel about a father who leaves a diary for the child who will be born in his absence («let's make a baby — father and mother's day diary from the womb»). 3 languages: English, Portuguese and French. Book noted in the conversation as «book 10». PDF file available. Author to be confirmed.",
    },
    fr: {
      title: "Faisons un Bébé — Spécial Enfants",
      synopsis:
        "Roman sur un père qui laisse un journal pour l'enfant qui naîtra en son absence («let's make a baby — father and mother's day diary from the womb»). 3 langues : anglais, portugais et français. Livre indiqué dans la conversation comme « livre 10 ». Fichier PDF disponible. Auteur à confirmer.",
    },
  },
  "the-ultimate-shortcut-to-heaven": {
    pt: {
      title: "O Atalho Definitivo para o Céu (Edição em Inglês)",
    },
    es: {
      title: "El Atajo Definitivo al Cielo (Edición en Inglés)",
      synopsis:
        "«El Espíritu Santo escribió este libro con sentido de urgencia para intentar evitar más infortunios y sufrimientos innecesarios en la actualidad y para evitar que las personas se multipliquen en el infierno tras la muerte del cuerpo.» Inglés, 112 páginas, Xulon Press (2020), ISBN 978-1631297557. Libro indicado en la conversación como «libro 3». Compra: https://www.amazon.com.br/dp/B08FCSYK54",
    },
    en: {
      synopsis:
        "«The Holy Spirit wrote this book with a sense of urgency to try and prevent further unnecessary misfortunes and suffering currently and to stop people from flooding to hell after death of the body.» English, 112 pages, Xulon Press (2020), ISBN 978-1631297557. Book noted in the conversation as «book 3». Buy: https://www.amazon.com.br/dp/B08FCSYK54",
    },
    fr: {
      title: "Le Raccourci Ultime vers le Ciel (Édition Anglaise)",
      synopsis:
        "«L'Esprit Saint a écrit ce livre avec un sens d'urgence pour essayer d'éviter d'autres malheurs et souffrances inutiles actuellement et pour empêcher les gens d'affluer en enfer après la mort du corps.» Anglais, 112 pages, Xulon Press (2020), ISBN 978-1631297557. Livre indiqué dans la conversation comme « livre 3 ». Achat : https://www.amazon.com.br/dp/B08FCSYK54",
    },
  },
};

function fieldsFor(
  item: { slug: string },
  locale?: Locale,
): ContentFields | undefined {
  if (!locale) return undefined;
  return contentTranslations[item.slug]?.[locale];
}

/** Título do item no locale indicado (fallback: título original da BD). */
export function localizedTitle<T extends { slug: string; title: string }>(
  item: T,
  locale?: Locale,
): string {
  return fieldsFor(item, locale)?.title ?? item.title;
}

/** Sinopse do item no locale indicado (fallback: sinopse original da BD). */
export function localizedSynopsis<T extends LocalizableContent>(
  item: T,
  locale?: Locale,
): string | null {
  return fieldsFor(item, locale)?.synopsis ?? item.synopsis ?? null;
}

/** Devolve o item com título/sinopse traduzidos quando existir tradução. */
export function localizeContent<T extends LocalizableContent>(
  item: T,
  locale?: Locale,
): T {
  const fields = fieldsFor(item, locale);
  if (!fields) return item;

  const next: LocalizableContent = { ...item };
  if (fields.title !== undefined) next.title = fields.title;
  if (fields.synopsis !== undefined) next.synopsis = fields.synopsis;
  return next as T;
}

/** Versão em lote de localizeContent. */
export function localizeContentList<T extends LocalizableContent>(
  items: readonly T[],
  locale?: Locale,
): T[] {
  return items.map((item) => localizeContent(item, locale));
}

// ---------------------------------------------------------------------------
// Géneros (nomes vivem nos dicionários, sob a chave "genres")
// ---------------------------------------------------------------------------

export type GenreNames = Record<string, string | undefined>;

/** Nome do género no idioma do dicionário (fallback: nome original da BD). */
export function localizedGenreName(
  genre: { slug: string; name: string },
  names?: GenreNames,
): string {
  return names?.[genre.slug] ?? genre.name;
}

/** Devolve os géneros com os nomes traduzidos pelo slug. */
export function localizeGenres<T extends { slug: string; name: string }>(
  genres: readonly T[],
  names?: GenreNames,
): T[] {
  if (!names) return [...genres];
  return genres.map((genre) => ({
    ...genre,
    name: localizedGenreName(genre, names),
  }));
}
