"""Real topic images for the demo content.

The images were sourced from Wikimedia Commons and downloaded into
``app/static/images/topics`` so the demo does not depend on the network at
runtime. Each record keeps the author, licence and source page so the UI can
show proper attribution.
"""

from __future__ import annotations

IMAGE_LIBRARY: dict[str, dict] = {
    "overview-diagram": {
        "src": "/static/images/topics/overview-diagram.png",
        "alt": "Labelled diagram of the human digestive system",
        "caption": "The digestive tract from mouth to large intestine, with the accessory organs.",
        "credit": "Mariana Ruiz (LadyofHats), Jmarchn",
        "license": "Public domain",
        "source": "https://commons.wikimedia.org/wiki/File:Digestive_system_diagram_en.svg",
    },
    "digestion-process": {
        "src": "/static/images/topics/digestion-process.jpg",
        "alt": "The stages of the digestive process",
        "caption": "Food is mechanically and chemically broken down as it moves through the tract.",
        "credit": "OpenStax College",
        "license": "CC BY 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:2405_Digestive_Process.jpg",
    },
    "mouth-anatomy": {
        "src": "/static/images/topics/mouth-anatomy.jpg",
        "alt": "The mouth and salivary glands",
        "caption": "Teeth, tongue and salivary glands begin mechanical and chemical digestion.",
        "credit": "Wikimedia Commons",
        "license": "Public domain",
        "source": "https://commons.wikimedia.org/wiki/File:Illu03_mouth.jpg",
    },
    "oesophagus-anatomy": {
        "src": "/static/images/topics/oesophagus-anatomy.jpg",
        "alt": "The oesophagus and its position",
        "caption": "The muscular tube that carries the bolus from the throat to the stomach.",
        "credit": "training.seer.cancer.gov",
        "license": "Public domain",
        "source": "https://commons.wikimedia.org/wiki/File:Illu_esophagus.jpg",
    },
    "stomach-anatomy": {
        "src": "/static/images/topics/stomach-anatomy.png",
        "alt": "Labelled anatomy of the stomach",
        "caption": "Fundus, body, pylorus and the exit into the duodenum.",
        "credit": "ignis",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Anatomy_of_stomach_numbered.png",
    },
    "stomach-interior": {
        "src": "/static/images/topics/stomach-interior.jpg",
        "alt": "The inside wall of the stomach",
        "caption": "Gastric folds increase the surface area of the stomach lining.",
        "credit": "cancer.gov",
        "license": "Public domain",
        "source": "https://commons.wikimedia.org/wiki/File:Illu_stomach.jpg",
    },
    "small-intestine-anatomy": {
        "src": "/static/images/topics/small-intestine-anatomy.png",
        "alt": "Anatomy of the small intestine",
        "caption": "Duodenum, jejunum and ileum, where most digestion and absorption take place.",
        "credit": "BruceBlaus (Blausen Medical)",
        "license": "CC BY 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Blausen_0817_SmallIntestine_Anatomy.png",
    },
    "small-intestine-villi": {
        "src": "/static/images/topics/small-intestine-villi.jpg",
        "alt": "The wall of the small intestine",
        "caption": "Villi and microvilli greatly increase the surface area for absorption.",
        "credit": "Sunshineconnelly (Wikibooks)",
        "license": "CC BY 3.0",
        "source": (
            "https://commons.wikimedia.org/wiki/"
            "File:Anatomy_and_physiology_of_animals_Wall_of_small_intestine_showing_villi.jpg"
        ),
    },
    "large-intestine-anatomy": {
        "src": "/static/images/topics/large-intestine-anatomy.png",
        "alt": "Anatomy of the large intestine",
        "caption": "The colon, caecum, rectum and anal canal.",
        "credit": "BruceBlaus (Blausen Medical)",
        "license": "CC BY 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Blausen_0603_LargeIntestine_Anatomy.png",
    },
    "large-intestine-histology": {
        "src": "/static/images/topics/large-intestine-histology.jpg",
        "alt": "Histology of the large intestine",
        "caption": "A cross-section showing the muscular wall and glandular lining of the colon.",
        "credit": "OpenStax College",
        "license": "CC BY 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:2421_Histology_of_the_Large_IntestineN.jpg",
    },
    "digestive-organs": {
        "src": "/static/images/topics/digestive-organs.jpg",
        "alt": "The abdominal digestive organs in place",
        "caption": "The stomach, liver, gall bladder and intestines inside the abdomen.",
        "credit": "Sue Clark",
        "license": "Public domain",
        "source": "https://commons.wikimedia.org/wiki/File:Digestive_organs_page_83.jpg",
    },
    "digestive-tract-illustration": {
        "src": "/static/images/topics/digestive-tract-illustration.jpg",
        "alt": "The upper digestive tract",
        "caption": "The oesophagus, stomach and small intestine shown together.",
        "credit": "Unknown illustrator",
        "license": "Public domain",
        "source": "https://commons.wikimedia.org/wiki/File:Esophagus,_stomach,_small_intestine.jpg",
    },
}

# Two images per demo unit. The order controls which image appears first.
UNIT_IMAGE_KEYS: dict[str, list[str]] = {
    "Introduction to Digestion": ["overview-diagram", "digestion-process"],
    "Mouth and Oesophagus": ["mouth-anatomy", "oesophagus-anatomy"],
    "Structure and Function of the Stomach": ["stomach-anatomy", "stomach-interior"],
    "The Small Intestine": ["small-intestine-anatomy", "small-intestine-villi"],
    "The Large Intestine": ["large-intestine-anatomy", "large-intestine-histology"],
    "The Complete Digestion Process": ["digestive-tract-illustration", "digestive-organs"],
}

# Keyword matching for uploaded documents that happen to cover these topics.
_TOPIC_KEYWORDS: list[tuple[list[str], list[str]]] = [
    (
        ["digestive system", "digestion", "alimentary canal", "digestive tract"],
        ["overview-diagram", "digestion-process"],
    ),
    (["mouth", "oesophagus", "esophagus", "swallow", "peristalsis"], ["mouth-anatomy", "oesophagus-anatomy"]),
    (["stomach", "gastric", "pepsin", "chyme"], ["stomach-anatomy", "stomach-interior"]),
    (["small intestine", "villi", "duodenum", "jejunum", "ileum"], ["small-intestine-anatomy", "small-intestine-villi"]),
    (["large intestine", "colon", "faeces", "rectum"], ["large-intestine-anatomy", "large-intestine-histology"]),
]


def _copy(record: dict) -> dict:
    return dict(record)


def images_for_topic(text: str) -> list[dict]:
    """Return curated Commons images that match a unit title or body text."""
    lower = text.lower()
    for keys, matches in UNIT_IMAGE_KEYS.items():
        if keys.lower() in lower:
            return [_copy(IMAGE_LIBRARY[key]) for key in matches]
    for keywords, keys in _TOPIC_KEYWORDS:
        if any(keyword in lower for keyword in keywords):
            return [_copy(IMAGE_LIBRARY[key]) for key in keys]
    return []
