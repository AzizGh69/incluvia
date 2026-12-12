"""Content of the ontology (CONTEXT.md section 5.1, D-14 and D-15).

Edit this file, then run `python -m app.ontology.load` again.

- Names: French, English, Arabic. Arabic names are marked as needing human review.
- Tunisian names are added by a separate task, under the language codes "aeb-Arab" and "aeb-Latn".
- Auditor notes, the results, and the links not marked as confirmed are still proposals.
"""

# code: (French, English, Arabic)
NEEDS = {
    "mobility": ("Mobilité / fauteuil roulant", "Mobility / wheelchair", "الحركة / الكرسي المتحرك"),
    "sensory": ("Autisme / sensoriel", "Autism / sensory", "التوحد / الحساسية الحسية"),
    "vision": ("Cécité / malvoyance", "Blind / low vision", "كف البصر / ضعف البصر"),
    "hearing": ("Surdité / malentendance", "Deaf / hard of hearing", "الصمم / ضعف السمع"),
}

RESULTS = {
    "met": ("Adapté", "Suitable", "ملائم"),
    "partly_met": ("Partiellement adapté", "Partly suitable", "ملائم جزئيا"),
    "not_met": ("Non adapté", "Not suitable", "غير ملائم"),
    "not_applicable": ("Non applicable", "Not applicable", "لا ينطبق"),
}

# "needs" gives each need and whether the link is confirmed by a decision.
CRITERIA = {
    "wheelchair_ramps": {
        "names": ("Rampes pour fauteuil roulant", "Wheelchair ramps", "منحدرات للكراسي المتحركة"),
        "needs": {"mobility": False},
        "auditor_note": "Whether there is a ramp wherever there are steps, and whether it is usable.",
    },
    "table_height": {
        "names": ("Hauteur des tables", "Table height", "ارتفاع الطاولات"),
        "needs": {"mobility": False},
        "auditor_note": "Whether tables are too high for a wheelchair user, and whether lower ones are available.",
    },
    "spacing": {
        "names": ("Espace de circulation", "Spacing", "المساحة المتاحة للتنقل"),
        "needs": {"mobility": False, "vision": False},
        "auditor_note": "Whether there is enough room to move between tables, furniture and other obstacles.",
    },
    "toilet_passage": {
        "names": ("Accès aux toilettes", "Toilet passage", "الممر إلى المراحيض"),
        "needs": {"mobility": False},
        "auditor_note": "Whether the way to the toilets and their entrance are wide enough and unobstructed.",
    },
    "sign_language": {
        "names": ("Langue des signes", "Sign language", "لغة الإشارة"),
        "needs": {"hearing": False},
        "auditor_note": "Whether any staff can communicate in sign language.",
    },
    "written_communication": {
        "names": ("Communication écrite", "Written communication", "التواصل الكتابي"),
        "needs": {"hearing": True},
        "auditor_note": "Whether staff can communicate in writing, and whether key information is available in written form.",
    },
    "visual_alerts": {
        "names": ("Alertes visuelles", "Visual alerts", "التنبيهات المرئية"),
        "needs": {"hearing": True},
        "auditor_note": "Whether sound alerts, such as alarms or order calls, also have a visual signal.",
    },
    "braille_menu": {
        "names": ("Menu en braille", "Braille menu", "قائمة طعام بطريقة برايل"),
        "needs": {"vision": False},
        "auditor_note": "Whether a braille menu is available.",
    },
    "ambiance": {
        "names": ("Ambiance", "Ambiance", "الأجواء"),
        "needs": {"sensory": False},
        "auditor_note": "What the atmosphere is like, such as noise, lighting and crowding.",
    },
    "animal_friendly": {
        "names": ("Animaux acceptés", "Animal friendly", "الترحيب بالحيوانات"),
        "needs": {"sensory": False, "vision": False},
        "auditor_note": "Whether animals are welcome, with service dogs noted separately.",
    },
}
