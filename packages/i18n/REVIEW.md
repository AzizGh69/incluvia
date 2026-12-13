# Translations to review

French is the source language. Arabic and English were written for the demo and **must be checked by a person before any public use**.

## Arabic: needs a native Arabic speaker

The Arabic is Modern Standard Arabic, kept short and plain. Every text has to be read by a native Arabic speaker, ideally one who uses the app with a screen reader. Check in particular:

| Text (French) | Arabic used | Doubt |
| --- | --- | --- |
| Score (from an audit) | تقييم، التقييم العام | Same word as Hiba's components (packages/ui). It must stay distinct from reviews: is تقييم clear enough for an audit score, or is درجة better? |
| Avis (reviews) | رأي، آراء الزوار | Chosen so that reviews never use the word for scores (CONTEXT.md 7). Is مراجعة more natural? |
| Audit, audité | تدقيق، مكان تم تدقيقه | Is "تدقيق" understood as an accessibility check, or does it sound like accounting? |
| Accessibilité | إمكانية الوصول | Common term; check it reads well in titles. |
| Préférences, vos meilleurs choix | التفضيلات، أفضل الخيارات لك | `preferences`, `match` and `welcome`: the questions of the first visit. Nothing may suggest that a need is an illness. |
| Vérifié / Référencé | تم التحقق / مُدرج | "Référencé": added by the business, checked by nobody. It must not sound like a guarantee, nor like a warning. |
| Adapté, en partie, obstacle, non évalué | مهيّأ، جزئيًا، عائق، غير مقيّم | `access`: status of each item. "غير مقيّم" must not sound negative. Is مهيّأ or ملائم better everywhere? |
| Prepared questions of the assistant (`local`) | مطاعم دون درج عند المدخل… | The words are also recognised by `localAnswer.ts`: change both together. |
| Everyday answers of the assistant (`local.say`) | مرحبًا! قل لي عمّ تبحث… | Fixed sentences. "تم التحقق" and "مُدرج" must stay the words of the badges. Is the tone friendly enough? |
| Selon l’établissement | من المؤسسة | Title of the text written by the business. It must be clearly different from our assessment. |
| Menu (short screens) | خيارات | "Options". Chosen over قائمة, which is already the list view. |
| Vérifié sur place | تم التحقق في الموقع | Says that our team or an association checked on site. It must sound stronger than the next two, without promising a certification. |
| Selon les visiteurs | من الزوار | Opinions, not checked. |
| Obstacles / Partiellement adapté / Adapté | عوائق / ملائم جزئيًا / ملائم | Headings of the findings of a place. |
| Questions about a place (`assistant.about`) | هل هو ملائم لـ…؟ | Wording about people with disabilities: "كفيف", "أصم", "متوحد". It must be respectful. |
| Map styles (`look`) | عادي / قمر صناعي / تباين عالٍ | Names of the three map styles. |
| Voir toute la fiche | عرض البطاقة الكاملة | "بطاقة" is used for the profile of a place. |
| Légende | دليل الخريطة | Or مفتاح الخريطة? |
| Plan (view) | مخطط | Or خريطة مسطحة? |
| Codes promo | رموز التخفيض | In Tunisia, "كود" or "قسيمة تخفيض" may be more usual. |
| Donnée d'exemple, lieu fictif | بيانات تجريبية، مكان وهمي | Check that وهمي does not sound negative ("fake"). Maybe مكان افتراضي. |
| Chiens d'assistance | كلاب المساعدة | Or كلاب الإرشاد for guide dogs only? |
| Publié le … | نُشر في … | |
| Plural forms | مكانًا، رأيًا، آراء… | Arabic has six forms (zero, one, two, few, many, other). Check each one in locales/ar/user.json. |
| Log in, log out | تسجيل الدخول، تسجيل الخروج | Common on websites. On a phone the button shows the short دخول / خروج: are they clear enough? |
| « Seuls les comptes visiteurs peuvent publier un avis » (a business account tries to post a review) | يمكن لحسابات الزوار فقط نشر رأي | « Comptes visiteurs » follows آراء الزوار of the reviews. Is حسابات الزوار clear for an account that is not a business, or is حساب مستخدم better? |
| « 3 lieux, zoomer » (a group of markers) | 3 أماكن، تكبير ; 2 مكانان ; 11 مكانًا | The number is written in digits so that it matches the visible count. Is the agreement after a digit natural, especially مكانان for 2? |
| Nom affiché | الاسم الظاهر | Or الاسم المعروض? |
| Mot de passe | كلمة المرور | Or كلمة السر, more usual in Tunisia? |
| Your rating (stars) | تقديرك بالنجوم | Chosen to avoid تقييم, which is the word for scores. |
| Write a review | اكتب رأيك | Imperative, like the other buttons. Check the tone. |
| Bad words refused | كلمات غير مقبولة | Polite on purpose. Check it does not sound like an accusation. |
| Report a review | الإبلاغ عن رأي، بلاغ | Is إبلاغ clear and neutral, or does it sound like a complaint to the police? |
| Administrators | المشرفون | Or المسؤولون? |
| Shop (category) | متجر | Or محل, more usual in Tunisia? |
| AI and privacy page (`trust.*`), note in the chat | الذكاء الاصطناعي والخصوصية، ليس لهذا المشروع أي شهادة مطابقة | Says what happens to personal data: every sentence must mean exactly the same as in French. Is شهادة مطابقة clear for a certification? |
| Characters left | بقي حرف واحد، بقيت 3 أحرف… | Six plural forms, said near the 2000-character limit. |
| Months | فيفري، أوت… | Dates use the ar-TN format, which gives the Tunisian month names. Keep them, or use فبراير, أغسطس? |

**Landing page** (`locales/ar/landing.json`): every text is new and needs the same review. Doubts:

| Text (French) | Arabic used | Doubt |
| --- | --- | --- |
| Un 8 sur 10 peut cacher un escalier. | تقييم 8 من 10 قد يخفي درجًا. | The main title. Is درج clear as "staircase", or is سلّم or دروج better in Tunisia? |
| Client ordinaire | حريف عادي | حريف is the Tunisian usage. Is زبون better for a formal text? |
| Comptoir | المنضدة | Or الكونتوار? |

The page also shows one Tunisian sentence, "n7eb 9ahwa hedya fi tounes", taken from the examples below.

The criterion names and the four results (ملائم، ملائم جزئيا، غير ملائم، لا ينطبق) are copied from the backend ontology (`backend/app/ontology/content.py`), where they are already marked as needing human review. Correct them there first, then here, so both say the same.

The names of the needs, the score levels and "من 10" come from Hiba's components (`packages/ui/src/i18n.tsx`), not from this package. They need the same review.

## Tunisian Derja in the fake assistant: needs a native Tunisian speaker

Derja is not an interface language. Only the assistant writes it, in the script of the person's message (D-35). Until Aziz's assistant is built, the fake API (`apps/user/src/api/fakeAssistant.ts`) answers with the sentences below. They were written for the demo, **not by a native speaker**, and must be read by one before anyone outside the team sees them. They can also serve as the reviewed examples given to Gemini (docs/TUNISIAN.md, plan step 4).

| Meaning | Arabic letters (`aeb-Arab`) | Arabizi (`aeb-Latn`) |
| --- | --- | --- |
| Here are the audited places I found in Tunis: … I show them on the map. | هاذوما البلايص المدققة اللي لقيتهم في تونس: … ورّيتهملك على الخريطة. | Hethom el blayes el mfa9dine elli l9ithom fi Tounes: … Warrithomlek 3al carta. |
| I sorted them by the … score. | رتّبتهم حسب التقييم متاع … | Rattebthom 7asb el note mta3 … |
| Careful: the problems found during the audit are written under each place. | رد بالك: المشاكل اللي تلقاو وقت التدقيق مكتوبة تحت كل بلاصة. | Rod belek: el machekel elli tal9aw wa9t el audit mektouba ta7t kol blasa. |
| I found no audited place as you want, and I don't want to make things up. | ما لقيت حتى بلاصة مدققة كيما تحب، وما نحبش نخترع. | Ma l9it 7atta blasa mfa9da kima t7eb, w ma n7ebch nekhtera3. |
| Sorry, I can't answer this, and I don't want to tell you something I'm not sure of. Tell me the city, the type of place and what you need, for example: … | سامحني، ما نعرفش نجاوبك على هاذي، وما نحبش نقلك حاجة موش متأكد منها. قلي المدينة ونوع البلاصة وشنوة تحتاج، مثلا: «نحب قهوة هادية في تونس». | Sama7ni, ma na3rafch njeweb 3la hethi, w ma n7ebch n9ollek 7aja mech mt2akked menha. 9olli el mdina, no3 el blasa w chnowa te7taj, mathalan: « n7eb 9ahwa hedya fi tounes ». |
| Hello! Tell me the city, … | عسلامة! قلي المدينة … | 3aslema! 9olli el mdina … |
| I'm moving the map to Sousse. | هاني نحرك الخريطة لـسوسة. | Hani n7arrek el carta l Soussa. |
| The map is back as it was. | رجعت الخريطة كيما كانت. | Rajja3t el carta kima kenet. |
| This is …, in Tunis: overall score 7 out of 10. I'm opening its page. | هاذي … في تونس: التقييم العام 7 على 10. هاني نحللك الصفحة متاعها. | Hethi … fi Tounes: el note el 3amma 7 3la 10. Hani n7allek el page mte3ha. |
| Near you (Tunis) | قريب منك (تونس) | 9rib menek (Tounes) |
| … score: 8 out of 10 | تقييم …: 8 على 10 | Note …: 8 3la 10 |
| The needs | الحركة، البصر، السمع | el 7araka, el nadhar, el sma3 |

Doubts to check in particular:

- **Audited**: مدققة / mfa9dine sounds like accounting, as in Arabic above. Is there a natural Derja word, or is "audit" (borrowed from French) clearer?
- **Problems or barriers**: مشاكل / machekel was chosen over عوائق, which is standard Arabic. Is it strong enough for a serious barrier?
- **Score**: تقييم / note. Tunisians often say "note" in Arabizi. Is that fine next to the stars of reviews, which must not be confused with scores (CONTEXT.md 7)?
- **Map**: خريطة in Arabic letters, "carta" in Arabizi. Is "carta" natural, or "kharita"?
- **Spelling of Arabizi**: 3, 7, 9 and 5 follow common use, but spellings vary (n7eb, nheb). Should the fake API detect more variants?
- **Words used to detect Derja** (`DERJA_ARABIC` and `DERJA_LATIN` in fakeAssistant.ts): are some of them also standard Arabic or French, which would give a wrong guess?
- In replies, the criterion names and results stay in Arabic (Arabic letters) or French (Arabizi), from the interface texts, and the auditors' notes stay as written (French in the sample). Is that acceptable for a Derja reply?

The Arabic texts of the assistant panel (`assistant.*` in locales/ar/user.json) are standard Arabic like the rest of the interface, and need the same review as the table above.

## English: plain English, quick check

- "Key" is used for the map legend (British English). "Legend" is also understood.
- From the ontology: "Spacing", "Toilet passage" and "Animal friendly" read awkwardly. Better names would be decided in the ontology first.

## What is not translated, on purpose

- Data from the API: place names, categories, cities, descriptions, criterion notes, reviews, promo descriptions. They show as written, each in its own direction (`dir="auto"`).
- The name Incluvia (D-51).
- Tunisian Derja: it is not an interface language. The chatbots use it, in Arabic letters or in Arabizi (D-35).
