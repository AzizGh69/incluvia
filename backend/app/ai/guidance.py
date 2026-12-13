"""What the audit AI is told about criteria, scores and Tunisian.

*Proposed*: everything here needs a human review before the demo.
- Results and score levels: by the team, and by people concerned by each need.
- Tunisian words and sentences: by native speakers (docs/TUNISIAN.md). They were not written by one.

There is no formula and no weight (D-31). The levels only keep suggestions consistent from one visit to the next.
"""

# How to choose between met, partly_met and not_met. not_applicable: the thing itself does not exist in the place.
RESULTS = {
    "wheelchair_ramps": "met: no steps at all, or a usable ramp at every step. partly_met: a ramp that is steep, narrow, movable or not everywhere. not_met: steps without a ramp.",
    "table_height": "met: some tables a wheelchair user can sit at. partly_met: only one, or hard to reach. not_met: only high or fixed tables. not_applicable: no tables for customers.",
    "spacing": "met: a wheelchair passes everywhere. partly_met: narrow in some spots. not_met: too tight or blocked.",
    "toilet_passage": "met: way and door wide, level and clear. partly_met: usable with difficulty. not_met: too narrow, blocked, or only by stairs. not_applicable: no toilets for customers.",
    "sign_language": "met: someone in the staff signs. partly_met: a few signs only. not_met: nobody signs.",
    "written_communication": "met: staff write when asked and key information is written. partly_met: only one of the two. not_met: neither.",
    "visual_alerts": "met: sound alerts also have a light or a screen. partly_met: only some of them. not_met: sound only. not_applicable: no sound alert or call of any kind.",
    "braille_menu": "met: a complete braille menu. partly_met: incomplete or out of date. not_met: none. not_applicable: a place without any menu or price list.",
    "ambiance": "met: calm, soft light, room to breathe. partly_met: some noise, strong light or crowding. not_met: very noisy, harsh or flashing light, or packed.",
    "animal_friendly": "met: animals are accepted, service dogs included. partly_met: service dogs only, or only in one area. not_met: service dogs are refused, or no animal at all is accepted.",
}

# Examples of a low, medium and high score for each need.
SCORE_LEVELS = {
    "mobility": {
        "low (0 to 3)": "Steps without a ramp, or nowhere to pass or sit: a wheelchair user cannot come in or use the place alone.",
        "medium (4 to 6)": "The person can come in, but with help or limits, such as a steep ramp, a narrow passage or toilets out of reach.",
        "high (7 to 10)": "Step-free or good ramp, room to move, a suitable table and reachable toilets. 9 or more only when all of these are suitable.",
    },
    "sensory": {
        "low (0 to 3)": "Very noisy, harsh or flashing light, or packed, with nowhere calmer.",
        "medium (4 to 6)": "Some noise, strong light or crowding, bearable or only in part of the place.",
        "high (7 to 10)": "Calm, soft light and space. A service dog is welcome.",
    },
    "vision": {
        "low (0 to 3)": "No braille menu, obstacles in the way, and a service dog refused.",
        "medium (4 to 6)": "Some help, such as clear passages or an accepted service dog, but nothing to read by touch.",
        "high (7 to 10)": "Braille menu, clear passages and service dog accepted.",
    },
    "hearing": {
        "low (0 to 3)": "Everything goes through speech and sound: nobody signs or writes, and alerts are sound only.",
        "medium (4 to 6)": "Staff can write or orders are displayed, but nobody signs or some alerts are sound only.",
        "high (7 to 10)": "Easy written exchanges and visual alerts. 9 or more only when someone signs too.",
    },
    "overall": {
        "low (0 to 3)": "At least one group cannot use the place, and the others meet important barriers.",
        "medium (4 to 6)": "Usable for some needs, with a serious barrier for at least one other.",
        "high (7 to 10)": "No serious barrier for any need. A serious barrier for one group keeps the overall score at 6 or less, whatever the other scores.",
    },
}

# Words heard in Tunisian, to understand them. Letters used as numbers: 3 = ع, 7 = ح, 9 = ق, 5 = خ.
TUNISIAN_WORDS = """
famma / فمة = there is; ma fammech / ما فماش = there is not; barcha / برشا = a lot; chwaya / شوية = a little;
dharej, droj / دروج = steps, stairs; rampe, monta7dar / منحدر = ramp; korsi moutaharrek / كرسي متحرك = wheelchair;
tawla, twel / طاولة، طواول = table, tables; 3alia / عالية = high; wata / واطية = low; dhay9a / ضيقة = narrow;
wes3a / واسعة = wide; t3adda, yet3adda / يتعدى = to pass; toilettes, mi7adh / توالات، ميحاض = toilets;
beb / باب = door; 7ess, sda3 / حس، صداع = noise; dhaw / ضو = light; m3abbi / معبي = crowded; rayedh / رايض = calm;
kelb / كلب = dog; y5alliw / يخليو = they allow; yektbou / يكتبو = they write; loghet el ichara / لغة الإشارة = sign language;
lista, menu / منيو = menu; mouch / موش = not; behi / باهي = good, fine; normal / نورمال = fine, as usual
"""

# Given to the speech tool, which then writes them as we do. In Arabic letters on purpose: "rampe" in Latin letters did not
# help, رمب did (docs/TUNISIAN.md).
SPOKEN_TUNISIAN = [
    "رمب", "منحدر", "دروج", "كرسي متحرك", "توالات", "ميحاض", "ضيقة", "واسعة", "عالية", "واطية", "طاولة", "طواول", "الثنية",
    "هادية", "رايضة", "رايض", "حس", "صداع", "ضو", "معبي", "كلب مساعدة", "لغة الإشارة", "منيو", "برايل", "توحد",
    "بلاصة", "بلايص", "قهوة", "مطعم", "حانوت", "متحف", "برشا", "شوية", "فمة", "ما فماش", "عسلامة", "شنوة", "وين", "وقتاش",
    "كيفاش", "قداش", "نلوّج", "نحب", "متاع", "اللي", "توا", "هكا", "موش", "باهي", "قريب",
]

# How the voice speaks. *Proposed*: the Tunisian one was heard and liked by Aziz, a Tunisian speaker.
_TUNISIAN_VOICE = "warm native Tunisian from Tunis speaking everyday Tunisian Derja, not formal Arabic, not Egyptian"
VOICE_STYLES = {
    "fr": "warm, calm and clear French",
    "en": "warm, calm and clear English",
    "ar": "warm, calm and clear standard Arabic",
    "aeb-Arab": _TUNISIAN_VOICE,
    "aeb-Latn": _TUNISIAN_VOICE,
}

# Replies in each language: the tone and the spelling to follow.
REPLY_EXAMPLES = {
    "fr": "C'est noté pour la rampe. Et les toilettes, est-ce qu'on y passe facilement ?",
    "en": "Noted for the ramp. What about the toilets: is the way wide enough?",
    "ar": "تم تسجيل المنحدر. وماذا عن المراحيض، هل الطريق إليها واسع؟",
    "aeb-Arab": "باهي، قيّدت المنحدر. والتوالات، الثنية ليها واسعة؟",
    "aeb-Latn": "Behi, 9ayyadt er-rampe. W toilettes, eththniya lihom wes3a?",
}

SERVICE_DOG_QUESTION = {
    "fr": "Est-ce que je peux venir avec mon chien d'assistance ?",
    "en": "Can I bring in my service dog?",
    "ar": "هل يمكنني الدخول مع كلب المساعدة الخاص بي؟",
    "aeb-Arab": "نجم ندخل معايا كلب المساعدة متاعي؟",
    "aeb-Latn": "Najjem nod5ol m3aya kelb l mousa3da mte3i?",
}

# Sent instead of the AI's reply when it recorded something that is not in the message.
SAY_AGAIN = {
    "fr": "Je n'ai pas pu tout noter avec certitude. Pouvez-vous préciser : {criteria} ?",
    "en": "I could not record everything with certainty. Can you give more detail on: {criteria}?",
    "ar": "لم أتمكن من تسجيل كل شيء بشكل مؤكد. هل يمكنك التوضيح: {criteria}؟",
    "aeb-Arab": "ما نجمتش نقيّد كل شيء بالمضبوط. تنجم توضّح: {criteria}؟",
    "aeb-Latn": "Ma najjemtech n9ayyed kol chay bel madhbout. Tnajjem twadhah: {criteria}?",
}

# Asked when the auditor only said that the thing exists: that does not say whether a wheelchair user can use it.
# *Proposed*: the Tunisian sentences here and below were not checked by a Tunisian speaker yet.
IS_IT_USABLE = {
    "wheelchair_ramps": {
        "fr": "La rampe est-elle facile à utiliser, et y en a-t-il une partout où il y a des marches ?",
        "en": "Is the ramp easy to use, and is there one wherever there are steps?",
        "ar": "هل المنحدر سهل الاستعمال، وهل يوجد منحدر في كل مكان فيه درج؟",
        "aeb-Arab": "المنحدر ساهل؟ وفمة منحدر وين ما فمة دروج؟",
        "aeb-Latn": "Er-rampe sehla? W famma rampe win ma famma droj?",
    },
    "table_height": {
        "fr": "Une personne en fauteuil roulant peut-elle s'installer à certaines tables ?",
        "en": "Can a wheelchair user sit at some of the tables?",
        "ar": "هل يمكن لشخص على كرسي متحرك الجلوس إلى بعض الطاولات؟",
        "aeb-Arab": "الكرسي المتحرك يدخل تحت الطواول؟",
        "aeb-Latn": "El korsi el moutaharrek yod5ol ta7t et-twel?",
    },
    "toilet_passage": {
        "fr": "Le passage et la porte des toilettes sont-ils assez larges pour un fauteuil roulant ?",
        "en": "Are the way to the toilets and the door wide enough for a wheelchair?",
        "ar": "هل الطريق إلى المراحيض وبابها واسعان بما يكفي لكرسي متحرك؟",
        "aeb-Arab": "الثنية للتوالات والباب واسعين للكرسي المتحرك؟",
        "aeb-Latn": "Eththniya lel toilettes wel beb wes3in lel korsi el moutaharrek?",
    },
}

# Our own reply, when the AI's cannot be used: what was recorded, then what to look at.
NOTED = {
    "fr": "C'est noté : {criteria}.", "en": "Noted: {criteria}.", "ar": "تم تسجيل: {criteria}.",
    "aeb-Arab": "باهي، قيّدت: {criteria}.", "aeb-Latn": "Behi, 9ayyadt: {criteria}.",
}
LOOK_AT = {
    "fr": "Vous pouvez regarder maintenant : {criteria}.", "en": "You can look at these now: {criteria}.",
    "ar": "يمكنك الآن النظر إلى: {criteria}.", "aeb-Arab": "توا تنجم تشوف: {criteria}.",
    "aeb-Latn": "Tawa tnajjem tchouf: {criteria}.",
}
NOTHING_LEFT = {
    "fr": "Tous les critères sont remplis : vous pouvez terminer la visite.",
    "en": "Every criterion is filled in: you can end the visit.",
    "ar": "تم ملء جميع المعايير: يمكنك إنهاء الزيارة.",
    "aeb-Arab": "كل شيء تعمّر: تنجم توفّي الزيارة.",
    "aeb-Latn": "Kol chay t3ammar: tnajjem twaffi ez-ziyara.",
}

NOT_CHECKED = {"fr": "Non vérifié : {criteria}.", "en": "Not checked: {criteria}.", "ar": "لم يتم التحقق من: {criteria}."}
NOTHING_APPLIES = {
    "fr": "Aucun critère noté ne s'applique à ce besoin.",
    "en": "No recorded criterion applies to this need.",
    "ar": "لا ينطبق أي معيار مسجل على هذه الحاجة.",
}

# For the user assistant. The last sentence was checked by Aziz, a Tunisian speaker. The others were not (docs/TUNISIAN.md).
TUNISIAN_PLACE_WORDS = """
blasa, blayes / بلاصة، بلايص = place, places; 9ahwa / قهوة = café; mat3am / مطعم = restaurant; 7anout / حانوت = shop;
mat7af / متحف = museum; nlawwej, نلوّج = I am looking for; n7eb / نحب = I want; 9rib / قريب = near; wa9tech / وقتاش = when;
chnowa / شنوة = what; win / وين = where; nosken / نسكن = I live; ahaya / اهية = here it is; jaw / جو = good mood; kifech / كيفاش = how; mte3 / متاع = of; elli / اللي = that, which
Tone: "Samahni, ma najjemch na3tik ijeba tawa. 3awed jarreb ba3d chwaya."
"""

# *Proposed*: not checked by a Tunisian speaker yet (docs/TUNISIAN_REVIEW.md), except the one above.
TUNISIAN_REPLIES = {
    "aeb-Arab": """
لقيتلك 2 بلايص ينجمو يساعدوك. Boutique Exemple في تونس رايضة وضوها خفيف.
الدخلة ما فيهاش دروج، أما رد بالك: الثنية للتوالات ضيقة شوية.
سامحني، ما لقيت حتى قهوة تساعدك هوني. تحب نلوّجلك في مدينة أخرى؟
باهي، هاني وريتك سوسة عالخريطة. شنوة تحب تلقى غادي؟
""",
    "aeb-Latn": """
L9itlek 2 blayes ynajmou ysa3douk. Boutique Exemple fi Tounes rayedha w dhawha khfif.
El dakhla ma fihech droj, ama rod belek: eththniya lel toilettes dhay9a chwaya.
Sama7ni, ma l9it 7atta 9ahwa tsa3dek houni. T7eb nlawwejlek fi mdina okhra?
Behi, hani warritek Soussa 3al kharita. Chnowa t7eb tal9a ghadi?
""",
}


# What the assistant can say about the map itself (D-45), by title. Only facts decided in CONTEXT.md: no advice, no promise.
ABOUT_THE_MAP = {
    "Comment les scores sont donnés": (
        "Chaque lieu a un score global et quatre scores par besoin : mobilité, autisme et sensoriel, vue, audition. Ils vont "
        "de 0 à 10, et 10 est le meilleur. Une intelligence artificielle propose les scores à partir des observations "
        "faites sur place, puis une personne les vérifie et les confirme. Sans cette confirmation, rien n'est publié."
    ),
    "Comment les lieux sont évalués": (
        "Une personne visite le lieu sans prévenir et sans se présenter, pour voir l'accueil réel. Elle vérifie dix points : "
        "rampes, hauteur des tables, espace de passage, toilettes, langue des signes, communication écrite, alertes "
        "visuelles, menu en braille, ambiance et animaux d'assistance. L'établissement n'est pas prévenu."
    ),
    "La différence entre les scores et les avis": (
        "Les scores viennent de nos visites. Les avis et les étoiles viennent des utilisateurs et ne changent jamais les "
        "scores. Pour écrire un avis, il faut un compte. Les insultes et les images déplacées sont refusées, et chacun peut "
        "signaler un avis."
    ),
    "Comment ajouter un lieu sur la carte": (
        "Le propriétaire crée un compte dans l'espace entreprise et envoie une demande d'ouverture. Le lieu apparaît sur la "
        "carte après une visite et la confirmation des scores. Après des travaux, il peut demander une nouvelle visite."
    ),
}
