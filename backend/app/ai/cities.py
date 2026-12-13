"""The 24 governorates and some areas of Greater Tunis: where the map goes, and how people write their names online.

The spellings were checked by Aziz, a Tunisian speaker (docs/TUNISIAN.md). Positions are approximate city centres.
"""

import math

# name: (longitude, latitude, name in Arabic, other spellings)
CITIES: dict[str, tuple[float, float, str, tuple[str, ...]]] = {
    "Tunis": (10.1815, 36.8065, "تونس", ("tounes", "tunus")),
    "Ariana": (10.1647, 36.8625, "أريانة", ("aryana",)),
    "Ben Arous": (10.2189, 36.7533, "بن عروس", ("benarous", "ben 3rous", "ben arorus", "fouchana", "fouchena", "فوشانة")),
    "Manouba": (10.0972, 36.8101, "منوبة", ("mannouba",)),
    "Nabeul": (10.7376, 36.4561, "نابل", ("nabel", "naboul")),
    "Zaghouan": (10.1429, 36.4029, "زغوان", ("zaghwan", "zaghouen")),
    "Bizerte": (9.8739, 37.2744, "بنزرت", ("bizerta", "benzart", "bnzart", "binzart", "bizert")),
    "Béja": (9.1817, 36.7256, "باجة", ("beja", "bja")),
    "Jendouba": (8.7802, 36.5011, "جندوبة", ("jandouba",)),
    "Le Kef": (8.7049, 36.1742, "الكاف", ("kef", "el kef")),
    "Siliana": (9.3708, 36.0849, "سليانة", ("sliana",)),
    "Sousse": (10.6369, 35.8256, "سوسة", ("soussa", "sousa")),
    "Monastir": (10.8262, 35.7643, "المنستير", ("mestir",)),
    "Mahdia": (11.0622, 35.5047, "المهدية", ("mahdiya", "mahdieh")),
    "Sfax": (10.7603, 34.7406, "صفاقس", ("sfaks", "sfa9", "sfa9es")),
    "Kairouan": (10.0963, 35.6781, "القيروان", ("qairouan", "9irwen", "kairwan", "9ayrawen", "9airouan")),
    "Kasserine": (8.8365, 35.1676, "القصرين", ("gasrine", "9asrine", "9asserine")),
    "Sidi Bouzid": (9.4849, 35.0382, "سيدي بوزيد", ("sidibouzid", "sidi bou zid")),
    "Gabès": (10.0982, 33.8815, "قابس", ("gabes", "9abes", "gabs")),
    "Médenine": (10.5055, 33.3549, "مدنين", ("medenine", "mednine")),
    "Tataouine": (10.4518, 32.9297, "تطاوين", ("tatawin",)),
    "Gafsa": (8.7842, 34.4250, "قفصة", ("9afsa",)),
    "Tozeur": (8.1335, 33.9197, "توزر", ("touzeur",)),
    "Kébili": (8.9690, 33.7044, "قبلي", ("kebili", "9bili", "kbeli")),
}

# Areas of Greater Tunis that people name instead of the governorate. Same fields. These spellings were not checked yet.
AREAS: dict[str, tuple[float, float, str, tuple[str, ...]]] = {
    "La Marsa": (10.3247, 36.8782, "المرسى", ("marsa", "el marsa", "lmarsa")),
    "Gammarth": (10.2890, 36.9130, "قمرت", ("gamarth", "gammart", "9amart")),
    "Sidi Bou Said": (10.3410, 36.8700, "سيدي بوسعيد", ("sidi bou", "sidi bousaid", "sidi bou saïd", "sidi bou s3id")),
    "Hammam Lif": (10.3385, 36.7270, "حمام الأنف", ("hammam-lif", "hamam lif", "7amem lif")),
    "Ezzahra": (10.3050, 36.7430, "الزهراء", ("zahra", "ez-zahra")),
    "Radès": (10.2740, 36.7670, "رادس", ("rades",)),
    "Mégrine": (10.2340, 36.7690, "مقرين", ("megrine", "magrine")),
    "Banlieue nord": (10.3180, 36.8870, "الضاحية الشمالية", ("northern suburbs", "dha7ya chamaliya")),
    "Banlieue sud": (10.2850, 36.7500, "الضاحية الجنوبية", ("southern suburbs", "dha7ya janoubiya")),
}
# What each name covers besides itself. A place keeps the most precise name.
_NORTH = ("La Marsa", "Gammarth", "Sidi Bou Said")
_SOUTH = ("Hammam Lif", "Ezzahra", "Radès", "Mégrine")
_COVERS = {
    "Tunis": _NORTH, "Banlieue nord": _NORTH, "Ben Arous": _SOUTH, "Banlieue sud": ("Ben Arous", *_SOUTH),
}


def covered(name: str) -> tuple[str, ...]:
    """The cities of the places to look at when someone asks for this city or area."""
    return (name, *_COVERS.get(name, ()))


def wider(name: str | None) -> str | None:
    """The suburb around an area, to look close by before looking everywhere."""
    return "Banlieue nord" if name in _NORTH else "Banlieue sud" if name in _SOUTH else None


def nearest_city(longitude: float, latitude: float) -> str:
    """The closest centre, which is enough to speak of an area. Near a border it can be the neighbour."""
    narrower = math.cos(math.radians(latitude))  # A degree of longitude is shorter than one of latitude.
    return min(
        CITIES, key=lambda name: ((CITIES[name][0] - longitude) * narrower) ** 2 + (CITIES[name][1] - latitude) ** 2
    )
