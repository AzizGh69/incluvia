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
| Mon besoin | احتياجي | Short label of the need selector. |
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
| Characters left | بقي حرف واحد، بقيت 3 أحرف… | Six plural forms, said near the 2000-character limit. |
| Months | فيفري، أوت… | Dates use the ar-TN format, which gives the Tunisian month names. Keep them, or use فبراير, أغسطس? |

The criterion names and the four results (ملائم، ملائم جزئيا، غير ملائم، لا ينطبق) are copied from the backend ontology (`backend/app/ontology/content.py`), where they are already marked as needing human review. Correct them there first, then here, so both say the same.

The names of the needs, the score levels and "من 10" come from Hiba's components (`packages/ui/src/i18n.tsx`), not from this package. They need the same review.

## English: plain English, quick check

- "Key" is used for the map legend (British English). "Legend" is also understood.
- From the ontology: "Spacing", "Toilet passage" and "Animal friendly" read awkwardly. Better names would be decided in the ontology first.

## What is not translated, on purpose

- Data from the API: place names, categories, cities, descriptions, criterion notes, reviews, promo descriptions. They show as written, each in its own direction (`dir="auto"`).
- The name Dauphine-Ey (Q-16).
- Tunisian Derja: it is not an interface language. The chatbots use it, in Arabic letters or in Arabizi (D-32).
