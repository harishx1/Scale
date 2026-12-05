"""Curated demo content: the Human Digestive System chapter (same source for all
three profiles, per the specification's demonstration strategy) plus a curated
quiz bank that keeps the live demo reliable."""

from .services.topic_images import images_for_topic


def _images(title: str) -> list[dict]:
    """Two real, locally cached images from Wikimedia Commons for each unit."""
    return images_for_topic(title)


SAMPLE_TITLE = "Human Digestive System"

SAMPLE_UNITS = [
    {
        "title": "Introduction to Digestion",
        "intro": "What digestion is, why the body needs it, and the organs that take part.",
        "est_minutes": 4,
        "source_ref": "Chapter 1, pages 1-2",
        "key_concepts": ["Digestion", "Mechanical digestion", "Chemical digestion", "Alimentary canal", "Enzymes"],
        "images": _images("Introduction to Digestion"),
        "content": """## What is digestion?
Digestion is the process by which the body breaks down food into small, soluble molecules that can be absorbed into the blood. It happens in two ways. Mechanical digestion physically breaks food apart, for example when teeth chew it. Chemical digestion uses enzymes to break large molecules into smaller ones.

> **Digestion:** the breakdown of large, insoluble food molecules into small, soluble molecules that can be absorbed.

## The digestive tract
The digestive tract, also called the alimentary canal, is a long tube that runs from the mouth to the anus. It includes the mouth, oesophagus, stomach, small intestine and large intestine. The liver, pancreas and gall bladder are accessory organs: they do not carry food, but they release substances that help digestion.

## Why it matters
Digested nutrients provide energy, build tissues and support every cell in the body. Anything that cannot be digested, such as most dietary fibre, passes into the large intestine and is later removed as waste.

## Key idea
Digestion is both mechanical and chemical, and each organ of the digestive tract has a specific job in the sequence.""",
    },
    {
        "title": "Mouth and Oesophagus",
        "intro": "How chewing, saliva and peristalsis begin the journey of food.",
        "est_minutes": 4,
        "source_ref": "Chapter 1, pages 2-3",
        "key_concepts": ["Saliva", "Amylase", "Bolus", "Epiglottis", "Peristalsis"],
        "images": _images("Mouth and Oesophagus"),
        "content": """## The mouth
Digestion begins in the mouth. Teeth cut and grind food (mechanical digestion), increasing its surface area. Salivary glands release saliva, which moistens the food and contains the enzyme salivary amylase. Amylase starts the chemical digestion of starch into simpler sugars.

> **Bolus:** the soft, rounded ball of chewed food that is swallowed.

## Swallowing
The tongue shapes the food into a bolus and pushes it to the back of the mouth. The epiglottis, a small flap, closes over the windpipe so food does not enter the airway. The bolus then enters the oesophagus.

## The oesophagus
The oesophagus is a muscular tube connecting the mouth to the stomach. Its walls contain circular and longitudinal muscles. Waves of contraction, called peristalsis, push the bolus downward. Gravity helps, but peristalsis works even when a person is lying down or upside down.

> **Peristalsis:** the wave-like contraction and relaxation of smooth muscle that moves food along the digestive tract.

## Key idea
The mouth performs both mechanical and chemical digestion, and peristalsis moves food through the oesophagus without relying on gravity.""",
    },
    {
        "title": "Structure and Function of the Stomach",
        "intro": "How the stomach churns food, begins protein digestion and protects itself.",
        "est_minutes": 5,
        "source_ref": "Chapter 2, pages 3-4",
        "key_concepts": ["Chyme", "Gastric juice", "Hydrochloric acid", "Pepsin", "Mucus", "Pyloric sphincter"],
        "images": _images("Structure and Function of the Stomach"),
        "content": """## A muscular bag
The stomach is a J-shaped muscular organ below the diaphragm. Its walls churn and mix food, turning the bolus into a thick liquid called chyme. The stomach stores food temporarily and releases it slowly into the small intestine.

## Gastric juice
The lining of the stomach contains gastric glands. They release gastric juice, which contains hydrochloric acid and the enzyme pepsin. Hydrochloric acid creates a strongly acidic environment (about pH 1.5-3.5). Pepsin begins the digestion of proteins into shorter chains of amino acids.

> **Pepsin:** a protein-digesting enzyme that works best in the acidic conditions of the stomach.

## Protection
The stomach lining also releases mucus. Mucus forms a protective layer that stops acid and pepsin from digesting the stomach wall itself.

## Exit
At the lower end of the stomach is the pyloric sphincter, a ring of muscle. It controls the release of chyme into the small intestine, making sure food leaves in small amounts.

## Key idea
The stomach mixes food, begins protein digestion and protects itself with mucus, then releases chyme in controlled amounts.""",
    },
    {
        "title": "The Small Intestine",
        "intro": "Where most chemical digestion and nutrient absorption take place.",
        "est_minutes": 5,
        "source_ref": "Chapter 3, pages 4-6",
        "key_concepts": ["Duodenum", "Jejunum", "Ileum", "Bile", "Pancreatic juice", "Villi", "Absorption"],
        "images": _images("The Small Intestine"),
        "content": """## Where most digestion happens
The small intestine is a long, narrow tube about 6-7 metres long. Most chemical digestion and almost all nutrient absorption happen here. It has three sections: the duodenum, the jejunum and the ileum.

## Digestive juices
Chyme entering the duodenum is mixed with bile from the liver (stored in the gall bladder) and pancreatic juice from the pancreas. Bile breaks large fat droplets into smaller ones, a process called emulsification. Pancreatic juice contains enzymes that digest carbohydrates, proteins, fats and nucleic acids. The wall of the small intestine also releases enzymes.

## Absorption
The inner surface of the small intestine is folded and covered with tiny finger-like projections called villi. Each villus contains capillaries and a lacteal. Villi greatly increase the surface area for absorption, so digested nutrients can pass into the blood or lymph quickly.

> **Villi:** finger-like projections of the small intestine wall that increase surface area for absorption.

## Key idea
The small intestine completes most digestion and absorbs nutrients, helped by bile, pancreatic juice and its highly folded, villi-covered surface.""",
    },
    {
        "title": "The Large Intestine",
        "intro": "How water is absorbed, helpful bacteria work, and waste is formed.",
        "est_minutes": 4,
        "source_ref": "Chapter 3, pages 6-7",
        "key_concepts": ["Large intestine", "Colon", "Water absorption", "Gut bacteria", "Fibre", "Faeces"],
        "images": _images("The Large Intestine"),
        "content": """## The final section
The large intestine, or colon, is wider and shorter than the small intestine. By the time material reaches it, most nutrients have already been absorbed. Its main job is to absorb water and salts from the remaining material.

## Gut bacteria
The large intestine contains a large community of bacteria. These bacteria help break down some plant fibres that human enzymes cannot digest. They also produce certain vitamins, including vitamin K and some B vitamins.

> **Fibre:** the parts of plant food that human enzymes cannot digest; fibre helps keep material moving through the large intestine.

## Forming waste
As water is absorbed, the remaining material becomes firmer and forms faeces. Faeces are stored in the rectum and leave the body through the anus. If too little water is absorbed, the faeces become hard and constipation can occur. If too much water is lost, for example through diarrhoea, the body can become dehydrated.

## Key idea
The large intestine absorbs water and salts, hosts helpful bacteria and compacts waste for removal.""",
    },
    {
        "title": "The Complete Digestion Process",
        "intro": "Putting the stages, enzymes and absorption together in the right order.",
        "est_minutes": 5,
        "source_ref": "Chapter 4, pages 7-8",
        "key_concepts": ["Amylase", "Protease", "Lipase", "Absorption", "Enzyme", "Sequence"],
        "images": _images("The Complete Digestion Process"),
        "content": """## Putting it in order
The digestive process follows a clear order:
1. Food is chewed and mixed with saliva in the mouth.
2. Peristalsis carries the bolus down the oesophagus.
3. The stomach churns food and begins protein digestion.
4. The small intestine completes digestion and absorbs nutrients.
5. The large intestine absorbs water and forms faeces.

## Enzymes at work
Each enzyme works on a particular substrate:
- Amylase breaks down starch into sugars.
- Pepsin and other proteases break proteins into amino acids.
- Lipases break fats into fatty acids and glycerol.

> **Enzyme:** a protein that speeds up a chemical reaction without being used up itself.

## Absorption and use
Digested nutrients are absorbed through villi into the blood. The blood carries glucose and amino acids to cells, where they are used for energy and growth. Fatty acids and glycerol are absorbed into lymph first, then enter the blood. Undigested material continues to the large intestine.

## Common misunderstanding
Food does not pass through the body in the order it is eaten without change. Digestion is a sequence of physical and chemical changes, and different nutrients are broken down by different enzymes at different stages.

## Key idea
Digestion is an ordered, enzyme-driven process: the same meal is mechanically and chemically broken down, absorbed, and the remainder removed as waste.""",
    },
]


QUIZ_BANK: dict[str, list[dict]] = {
    "Introduction to Digestion": [
        {
            "type": "mcq",
            "prompt": "What is digestion?",
            "options": [
                "The breakdown of food into small, soluble molecules",
                "The movement of food through the body only",
                "The storage of food in the stomach",
                "The production of saliva",
            ],
            "answer": "The breakdown of food into small, soluble molecules",
            "explanation": "Digestion breaks large, insoluble food molecules into small, soluble molecules that can be absorbed.",
            "concept": "Definition of digestion",
            "difficulty": "basic",
        },
        {
            "type": "tf",
            "prompt": "The liver and pancreas are accessory organs of digestion.",
            "options": ["True", "False"],
            "answer": "True",
            "explanation": "They do not carry food, but they release substances such as bile and digestive enzymes.",
            "concept": "Accessory organs",
            "difficulty": "basic",
        },
        {
            "type": "mcq",
            "prompt": "Which statement about mechanical and chemical digestion is correct?",
            "options": [
                "Mechanical digestion breaks food physically, while chemical digestion uses enzymes.",
                "Mechanical digestion uses enzymes, while chemical digestion breaks food physically.",
                "Both types of digestion only happen in the stomach.",
                "Chemical digestion only happens in the mouth.",
            ],
            "answer": "Mechanical digestion breaks food physically, while chemical digestion uses enzymes.",
            "explanation": "Chewing is mechanical digestion; enzymes carry out chemical digestion.",
            "concept": "Types of digestion",
            "difficulty": "intermediate",
        },
        {
            "type": "fill",
            "prompt": "The digestive tract is also called the _____.",
            "options": [],
            "answer": "alimentary canal|alimentary tract",
            "explanation": "The alimentary canal runs from the mouth to the anus.",
            "concept": "Alimentary canal",
            "difficulty": "intermediate",
        },
    ],
    "Mouth and Oesophagus": [
        {
            "type": "mcq",
            "prompt": "Which enzyme is found in saliva and starts starch digestion?",
            "options": ["Salivary amylase", "Pepsin", "Lipase", "Trypsin"],
            "answer": "Salivary amylase",
            "explanation": "Salivary amylase begins breaking starch into simpler sugars in the mouth.",
            "concept": "Salivary amylase",
            "difficulty": "basic",
        },
        {
            "type": "tf",
            "prompt": "Peristalsis only works when a person is standing upright.",
            "options": ["True", "False"],
            "answer": "False",
            "explanation": "Peristalsis works even when a person is lying down or upside down because it is muscular contraction.",
            "concept": "Peristalsis",
            "difficulty": "basic",
        },
        {
            "type": "fill",
            "prompt": "The small flap that stops food entering the windpipe is the _____.",
            "options": [],
            "answer": "epiglottis",
            "explanation": "The epiglottis closes over the windpipe during swallowing.",
            "concept": "Epiglottis",
            "difficulty": "intermediate",
        },
        {
            "type": "mcq",
            "prompt": "What is the main function of the oesophagus?",
            "options": [
                "To carry the bolus to the stomach using peristalsis",
                "To absorb most nutrients",
                "To store food for several hours",
                "To produce bile",
            ],
            "answer": "To carry the bolus to the stomach using peristalsis",
            "explanation": "The oesophagus is a muscular tube that moves the bolus to the stomach.",
            "concept": "Oesophagus",
            "difficulty": "intermediate",
        },
    ],
    "Structure and Function of the Stomach": [
        {
            "type": "mcq",
            "prompt": "Which acid is present in gastric juice?",
            "options": ["Hydrochloric acid", "Citric acid", "Sulfuric acid", "Lactic acid"],
            "answer": "Hydrochloric acid",
            "explanation": "Gastric juice contains hydrochloric acid, creating a strongly acidic environment.",
            "concept": "Gastric juice",
            "difficulty": "basic",
        },
        {
            "type": "tf",
            "prompt": "Pepsin digests proteins.",
            "options": ["True", "False"],
            "answer": "True",
            "explanation": "Pepsin begins the digestion of proteins into shorter chains of amino acids.",
            "concept": "Pepsin",
            "difficulty": "basic",
        },
        {
            "type": "fill",
            "prompt": "The thick liquid formed in the stomach is called _____.",
            "options": [],
            "answer": "chyme",
            "explanation": "Churning turns the bolus into chyme, which is released into the small intestine.",
            "concept": "Chyme",
            "difficulty": "intermediate",
        },
        {
            "type": "mcq",
            "prompt": "Why does the stomach release mucus?",
            "options": [
                "To protect its lining from acid and pepsin",
                "To digest fats",
                "To absorb water",
                "To speed up peristalsis",
            ],
            "answer": "To protect its lining from acid and pepsin",
            "explanation": "Mucus forms a protective layer so the stomach does not digest itself.",
            "concept": "Protective mucus",
            "difficulty": "intermediate",
        },
    ],
    "The Small Intestine": [
        {
            "type": "mcq",
            "prompt": "Where does most nutrient absorption take place?",
            "options": ["Small intestine", "Stomach", "Large intestine", "Oesophagus"],
            "answer": "Small intestine",
            "explanation": "Almost all nutrient absorption happens through the villi of the small intestine.",
            "concept": "Absorption",
            "difficulty": "basic",
        },
        {
            "type": "tf",
            "prompt": "Villi increase the surface area of the small intestine.",
            "options": ["True", "False"],
            "answer": "True",
            "explanation": "Villi are finger-like projections that greatly increase surface area for absorption.",
            "concept": "Villi",
            "difficulty": "basic",
        },
        {
            "type": "fill",
            "prompt": "The process in which bile breaks large fat droplets into smaller ones is called _____.",
            "options": [],
            "answer": "emulsification",
            "explanation": "Bile emulsifies fats, increasing the surface area for lipase enzymes.",
            "concept": "Emulsification",
            "difficulty": "intermediate",
        },
        {
            "type": "mcq",
            "prompt": "Which sequence correctly describes the parts of the small intestine?",
            "options": [
                "Duodenum, then jejunum, then ileum",
                "Ileum, then jejunum, then duodenum",
                "Jejunum, then duodenum, then ileum",
                "Duodenum, then ileum, then jejunum",
            ],
            "answer": "Duodenum, then jejunum, then ileum",
            "explanation": "Food passes from the duodenum to the jejunum and then the ileum.",
            "concept": "Small intestine sections",
            "difficulty": "advanced",
        },
    ],
    "The Large Intestine": [
        {
            "type": "mcq",
            "prompt": "What is the main function of the large intestine?",
            "options": ["Absorbing water and salts", "Digesting proteins", "Producing bile", "Absorbing most nutrients"],
            "answer": "Absorbing water and salts",
            "explanation": "Most nutrients are already absorbed, so the large intestine mainly absorbs water and salts.",
            "concept": "Large intestine function",
            "difficulty": "basic",
        },
        {
            "type": "tf",
            "prompt": "Gut bacteria can produce vitamin K.",
            "options": ["True", "False"],
            "answer": "True",
            "explanation": "Bacteria in the large intestine produce vitamin K and some B vitamins.",
            "concept": "Gut bacteria",
            "difficulty": "basic",
        },
        {
            "type": "fill",
            "prompt": "The large intestine is also called the _____.",
            "options": [],
            "answer": "colon",
            "explanation": "The large intestine is commonly called the colon.",
            "concept": "Colon",
            "difficulty": "intermediate",
        },
        {
            "type": "mcq",
            "prompt": "What can happen if too much water is absorbed in the large intestine?",
            "options": [
                "Faeces become hard and constipation can occur",
                "Faeces become watery",
                "Nutrient absorption stops",
                "Peristalsis stops",
            ],
            "answer": "Faeces become hard and constipation can occur",
            "explanation": "Excess water absorption hardens faeces, which can lead to constipation.",
            "concept": "Water balance",
            "difficulty": "intermediate",
        },
    ],
    "The Complete Digestion Process": [
        {
            "type": "mcq",
            "prompt": "Which enzyme breaks down starch?",
            "options": ["Amylase", "Pepsin", "Lipase", "Protease"],
            "answer": "Amylase",
            "explanation": "Amylase breaks starch into simpler sugars.",
            "concept": "Amylase",
            "difficulty": "basic",
        },
        {
            "type": "tf",
            "prompt": "Lipases break fats into fatty acids and glycerol.",
            "options": ["True", "False"],
            "answer": "True",
            "explanation": "Lipases digest fats into fatty acids and glycerol.",
            "concept": "Lipase",
            "difficulty": "basic",
        },
        {
            "type": "fill",
            "prompt": "A protein that speeds up a chemical reaction without being used up is called an _____.",
            "options": [],
            "answer": "enzyme",
            "explanation": "Enzymes speed up reactions and are not used up in the process.",
            "concept": "Enzymes",
            "difficulty": "intermediate",
        },
        {
            "type": "mcq",
            "prompt": "Which option lists the correct order of the digestive tract?",
            "options": [
                "Mouth, oesophagus, stomach, small intestine, large intestine",
                "Mouth, stomach, oesophagus, large intestine, small intestine",
                "Mouth, oesophagus, small intestine, stomach, large intestine",
                "Mouth, large intestine, stomach, small intestine, oesophagus",
            ],
            "answer": "Mouth, oesophagus, stomach, small intestine, large intestine",
            "explanation": "This is the order food follows as it moves through the digestive tract.",
            "concept": "Digestive sequence",
            "difficulty": "advanced",
        },
    ],
}


def check_for(unit_title: str) -> dict | None:
    bank = QUIZ_BANK.get(unit_title)
    if not bank:
        return None
    first = next((q for q in bank if q["type"] == "mcq"), None)
    if not first:
        return None
    return {
        "prompt": first["prompt"],
        "options": first["options"],
        "answer": first["answer"],
        "explanation": first["explanation"],
        "concept": first["concept"],
    }
