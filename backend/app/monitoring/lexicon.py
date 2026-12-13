"""What people complain about, in the words they use: French, English, Arabic and Tunisian in both scripts.

Every entry goes through the same folding as the bad-word filter (app/moderation/text.py), so accents, capitals, letter
variants and the usual spellings of arabizi do not matter. Words are separated by "|", and a space makes a phrase.

French and English words are compared as they are written, without accents. Only Tunisian in Latin letters, marked "~",
is compared by sound, because it has no fixed spelling: by sound, "blessé" (hurt) and "blasa" (a place) are the same.

A facility (a ramp, a toilet) is a problem when it is missing or out of order. A barrier (steps, a narrow door) is one
when it is there. An incident speaks for itself, and is never counted when the sentence denies it.
"""

from app.enums import CriterionCode, IssueCode

FACILITIES = {
    IssueCode.ENTRANCE: "rampe|rampe d acces|plan incline|entree|acces|porte d entree|ramp|entrance|access|way in|~rampa|~el bab|مدخل|منحدر|رمب|باب",
    IssueCode.CIRCULATION: "passage|allee|couloir|circulation|table|tables|place pour fauteuil|aisle|corridor|space|room to move|~tawla|~twewel|~blasa lel korsi|ممر|طاولة|طاولات|طاولة مناسبة",
    IssueCode.TOILETS: "toilettes|toilette|wc|sanitaires|toilet|toilets|restroom|bathroom|~mi7adh|~twalet|~twalat|مرحاض|مراحيض|حمام|توالات|ميحاض",
    IssueCode.EQUIPMENT: "ascenseur|monte charge|parking|place de parking|place pmr|lift|elevator|parking space|~sansour|~asenseur|مصعد|موقف|سنسور|باركينغ",
    IssueCode.COMMUNICATION: "langue des signes|interprete|sous titres|alerte visuelle|ecrit|par ecrit|ecrire|sign language|interpreter|captions|subtitles|visual alert|in writing|write it down|~loghat el ichara|لغة الاشارة|مترجم|كتابة|ترجمة",
    IssueCode.INFORMATION: "braille|menu en braille|menu audio|guidage tactile|bande podotactile|menu lisible|audio menu|large print|tactile|screen reader|lecteur d ecran|برايل|قائمة صوتية|ارشاد لمسي",
}

BARRIERS = {
    IssueCode.ENTRANCE: "une marche|deux marches|trois marches|marches|escalier|escaliers|seuil|a step|steps|stairs|staircase|~drouj|~darja|~droj|درج|درجة|دروج|سلالم|عتبة",
    IssueCode.CIRCULATION: "trop etroit|trop etroite|trop serre|trop serree|etroit|encombre|encombree|narrow|too tight|cluttered|blocked aisle|~dhayek|~dhay9a|~dayek|ضيق|ضيقة|مزدحم",
}

# Out of order, closed, unusable. With a facility in the same part of the sentence.
BROKEN = (
    "en panne|panne|casse|cassee|cassees|hs|hors service|ferme|fermee|fermees|fermes|verrouille|verrouillees|inaccessible|inaccessibles|impossible|"
    "bloque|bloquee|bloquees|encombrees|inutilisable|inutilisables|absent|absente|manque|dangereux|dangereuse|glissant|glissante|illisible|trop raide|"
    "occupe|occupee|broken|out of order|closed|locked|unusable|blocked|missing|unreachable|too steep|slippery|dangerous|unreadable|"
    "~mkasser|~mkassra|~msakker|~msakra|~msaker|~maskoura|~5asra|~5aser|~ma5dmouch|معطل|معطلة|مكسر|مكسور|مكسرة|مغلق|مغلقة|مسكر|مسكرة|خاسر|خاسرة|مستحيل|مسدود|خطير"
)
WORKS = "accessible|accessibles|adapte|adaptee|adaptees|adaptes|marche|marchent|fonctionne|fonctionnent|disponible|utilisable|works|work|working|available|usable|adapted|suitable|~yemchi|~ye5dem|~te5dem|~tnejem|يخدم|تخدم|يمشي|متاح|مهيا|مهياة|يعمل|تعمل"
NEGATIONS = (
    "pas|pas de|plus|plus de|aucun|aucune|sans|ni|jamais|no|not|none|without|never|nothing|isn t|aren t|doesn t|don t|didn t|wasn t|can t|cannot|couldn t|"
    "~ma famech|~mafamech|~mafammech|~famech|~ma fammech|~ma 3andhomch|~ma3andhomch|~mouch|~mech|~mich|~bla|~maghir|"
    "لا|ليس|ليست|لم|بدون|دون|بلا|غير|ما فماش|مافماش|فماش|ما عندهمش|ماعندهمش|موش|مش|لا يوجد|لا توجد"
)
# Read before anything else: these say that all is well, although they hold a word of the lists.
REASSURING = (
    "pas de probleme|aucun probleme|sans probleme|aucun souci|pas de souci|sans souci|rien a redire|pas trop|no problem|no problems|no issue|no issues|"
    "without any problem|without a problem|not a problem|~mochkla la|~ma famech mochkla|~famech mochkla|~bla mochkla|بدون مشكلة|بلا مشكلة|لا مشكلة|ما فماش مشكلة|"
    "tombe sur ce|tombee sur ce|tombe sur cet|tombee sur cet|tombe sur cette|tombee sur cette|tombe par hasard|tombee par hasard|"
    "tombe amoureux|tombee amoureuse|fell in love|fall in love|ca marche|"
    "not only|pas seulement|non seulement|n hesitez pas|ne manquez pas"
)

INCIDENTS = {
    IssueCode.INJURY: (
        "suis tombe|suis tombee|est tombe|est tombee|a chute|ai chute|une chute|blesse|blessee|blessure|accident|ambulance|urgences|hopital|"
        "i fell|fell down|fell on|fell off|injured|injury|got hurt|hospital|emergency room|~ti7t|~ta7et|~tjra7t|~sbitar|~isbitar|"
        "طحت|طاح|طاحت|سقطت|وقعت|جرح|جرحت|اصيب|اصيبت|حادث|اسعاف|مستشفى|سبيطار"
    ),
    IssueCode.REFUSED_ENTRY: (
        "refuse l entree|refuse l acces|refuse de nous servir|refuse de me servir|refuse mon chien|refuse notre chien|refuse le chien|interdit d entrer|"
        "pas laisse entrer|empeche d entrer|chien refuse|chien guide refuse|chien d assistance refuse|refused entry|denied entry|refused to serve|"
        "refused my guide dog|refused my dog|refused my service dog|refused us|turned away|turned us away|not allowed in|not let me in|not let us in|"
        "~ma 5allewnich ned5el|~ma5allewnich|~ma 5allounich|~mna3ouni|~mna3ouna|منعوني|منعونا|رفضوا دخول|رفضو دخول|ما خلاونيش|ماخلونيش|لم يسمحوا"
    ),
    IssueCode.TRAPPED: (
        "coince dans|coincee dans|bloque dans l ascenseur|bloquee dans l ascenseur|bloque dans les toilettes|bloquee dans les toilettes|reste bloque|restee bloquee|enferme dans|enfermee dans|"
        "stuck in|trapped in|locked in the|~we7let|~we7elt|وحلت|علقت في|محبوس"
    ),
    IssueCode.DISCRIMINATION: (
        "discrimination|discriminatoire|humilie|humiliee|humiliant|moque de|moques de|moquee|insulte|insultee|insultes|harcele|harcelee|"
        "discriminated|discriminatory|humiliated|humiliating|mocked|laughed at|insulted|harassed|~dha7kou 3lia|~dha7kou 3lina|"
        "تمييز|اهانة|اهانوني|سخروا|ضحكوا علي|ضحكو عليا|تنمر|شتموني"
    ),
    IssueCode.UNSAFE: (
        "sortie de secours bloquee|issue de secours bloquee|sortie de secours fermee|issue de secours fermee|incendie|electrocute|"
        "blocked emergency exit|emergency exit was blocked|emergency exit blocked|fire exit blocked|electric shock|مخرج الطوارئ مغلق|حريق"
    ),
}

STAFF = {
    IssueCode.STAFF: (
        "personnel desagreable|personnel impoli|accueil froid|mal accueilli|mal accueillie|mal recu|refuse d aider|refuse de m aider|refuse de nous aider|aucune aide|pas aide|"
        "rude staff|staff was rude|staff were rude|unhelpful|refused to help|no one helped|nobody helped|ignored us|ignored me|"
        "~ma 3awnounich|~ma3awnounich|~7ad ma 3awenni|~7ad ma3awenni|~ma 3awenni 7ad|~ma3awenni 7ad|سيئة المعاملة|معاملة سيئة|لم يساعدني|ما عاونونيش|ماعاونونيش|حد ما عاونني"
    )
}

# What a visit may have recorded about the same thing. Reviews that say otherwise deserve a second look sooner.
CRITERIA = {
    IssueCode.ENTRANCE: (CriterionCode.WHEELCHAIR_RAMPS,),
    IssueCode.CIRCULATION: (CriterionCode.SPACING, CriterionCode.TABLE_HEIGHT),
    IssueCode.TOILETS: (CriterionCode.TOILET_PASSAGE,),
    IssueCode.COMMUNICATION: (CriterionCode.SIGN_LANGUAGE, CriterionCode.WRITTEN_COMMUNICATION, CriterionCode.VISUAL_ALERTS),
    IssueCode.INFORMATION: (CriterionCode.BRAILLE_MENU,),
    IssueCode.REFUSED_ENTRY: (CriterionCode.ANIMAL_FRIENDLY,),
}
