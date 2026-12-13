"""Build experiments/<slug>.html: Laboratory Animals Used in Pharmacology (3D carousel atlas + worksheet).

Run from the XPRISM root:  python gen_atlas.py <slug> <no> <widths.json>
The shell, shared helpers and case-worksheet engine are taken from the IAEC page so the module behaves like the others.
"""
import json
import re
import sys
from pathlib import Path

SLUG, NO, WIDTHS = sys.argv[1], int(sys.argv[2]), json.loads(Path(sys.argv[3]).read_text())
ROOT = Path('.')
# /assets/ is cached for 30 days (Cloudflare and browsers), so the viewer's URL carries a hash of its contents.
import hashlib
M3D_V = hashlib.sha1((ROOT / 'static/assets/js/vendor/model3d.min.js').read_bytes()).hexdigest()[:8]
SRC = (ROOT / 'experiments').glob('*-animal-ethics-iaec-protocol.html')
src = next(SRC).read_text(encoding='utf-8')
MODS = {m['slug'].split('-', 1)[1]: m['title'] for m in json.loads((ROOT / 'lab' / 'modules.json').read_text(encoding='utf-8'))}
TITLE = 'Laboratory Animals Used in Pharmacology'
EXAM = 'To Identify the Common Laboratory Animals, Their Characteristics and Their Uses in Pharmacology'

# ------------------------------------------------------------------ the animals
ANIMALS = [
    dict(key='mouse', name='Mouse', sci='Mus musculus', accent='#8b5cf6', yaw=8, rest=7,
         model=dict(src='../assets/models/mouse.glb', yaw0=0, dir=1),
         views=['Front', 'Front three-quarter', 'Side', 'Rear three-quarter', 'Rear', 'Rear three-quarter', 'Side', 'Front three-quarter'],
         chips=[['Front', 0], ['Three-quarter', 1], ['Side', 2], ['Rear three-quarter', 3], ['Rear', 4]],
         tag='Small, inexpensive and quick to breed: the first choice for screening and acute toxicity.',
         strains=['Swiss albino', 'BALB/c', 'C57BL/6'],
         stats=[['Body weight', '20–30 g', 'adult, as used'], ['Lifespan', '2–3 years', ''], ['Gestation', '19–21 days', 'litter of 6–12'],
                ['Body temperature', '36.5–38.0 °C', ''], ['Heart rate', '300–800 /min', ''], ['Respiration', '100–200 /min', '']],
         features=['Small size: large groups and small amounts of drug are practical.',
                   'Short generation time: weaned at about 3 weeks and ready to breed at 6–8 weeks.',
                   'Inbred and genetically modified strains give uniform, reproducible responses.',
                   'Nocturnal, with a high metabolic rate, so doses per kg are higher than in humans.',
                   'Small blood volume (about 72 ml/kg) limits repeated sampling.'],
         uses=['Acute toxicity and LD50 estimation', 'Analgesic screens: hot plate and acetic acid writhing',
               'Anticonvulsant screens: maximal electroshock (MES) and PTZ seizures',
               'CNS behaviour: actophotometer, rota-rod, elevated plus maze, light–dark box, forced swim',
               'Gastrointestinal: charcoal meal transit and castor oil diarrhoea'],
         handling=[['Pick up', 'By the base of the tail onto a firm surface, then scruff the loose neck skin. Cupping or a tunnel is gentler.'],
                   ['I.v. route', 'Lateral tail vein, after warming the tail.'],
                   ['Blood', 'Tail vein or submandibular vein; retro-orbital only under anaesthesia.'],
                   ['Good-practice volumes', 'Oral 10 · s.c. 10 · i.p. 20 · i.v. 5 ml/kg']],
         note='Mice are social: house them in groups. Weigh every mouse on the day of dosing, because a few grams change the dose.',
         xp=['ld50-from-given-data', 'routes-of-drug-administration', 'locomotor-activity-actophotometer', 'muscle-relaxant-activity-rota-rod',
             'hepatic-enzyme-induction-phenobarbitone-sleeping-time', 'anticonvulsant-activity-mes-electroconvulsometer',
             'anticonvulsant-activity-ptz-induced-seizures', 'anxiolytic-activity-elevated-plus-maze', 'light-dark-box-anxiety',
             'analgesic-activity-eddys-hot-plate', 'analgesic-activity-acetic-acid-writhing', 'gastrointestinal-motility-charcoal-meal',
             'antidiarrhoeal-activity-castor-oil-model', 'y-maze-spontaneous-alternation', 'barnes-maze-spatial-memory',
             'forced-swim-test-antidepressant']),
    dict(key='rat', name='Rat', sci='Rattus norvegicus', accent='#0ea5e9', yaw=8, rest=1,
         model=dict(src='../assets/models/rat.glb', yaw0=0, dir=1),
         views=['Front', 'Front three-quarter', 'Side', 'Rear three-quarter', 'Rear', 'Rear three-quarter', 'Side', 'Front three-quarter'],
         chips=[['Front', 0], ['Three-quarter', 1], ['Side', 2], ['Rear three-quarter', 3], ['Rear', 4]],
         tag='Big enough for surgery and repeated samples, and a quick learner in mazes.',
         strains=['Wistar', 'Sprague-Dawley', 'Long-Evans'],
         stats=[['Body weight', '150–250 g', 'young adult, as used'], ['Lifespan', '2.5–3.5 years', ''], ['Gestation', '21–23 days', 'litter of 6–12'],
                ['Body temperature', '35.9–37.5 °C', ''], ['Heart rate', '250–450 /min', ''], ['Respiration', '70–115 /min', '']],
         features=['Has no gall bladder: bile flows continuously into the duodenum.',
                   'Cannot vomit, so it is not used for emetic or anti-emetic studies.',
                   'Large enough for cannulation, blood pressure recording and serial blood samples.',
                   'Learns tasks readily, which suits mazes and conditioned avoidance.',
                   'The oestrous cycle lasts 4–5 days; the uterus is primed with oestrogen before oxytocin assays.'],
         uses=['Inflammation: carrageenan paw oedema', 'Peptic ulcer: pylorus ligation (Shay rat)',
               'Diuretics (Lipschitz test), oral glucose tolerance, blood pressure and ECG',
               'Learning and memory: Y-maze, radial arm maze, Morris water maze, pole climbing',
               'Isolated tissues: ileum, uterus, fundus strip and anococcygeus'],
         handling=[['Pick up', 'Grasp gently around the shoulders, thumb under the jaw, and support the hindquarters; never by the tail tip.'],
                   ['I.v. route', 'Lateral tail vein.'],
                   ['Blood', 'Tail vein or saphenous vein; retro-orbital plexus only under anaesthesia.'],
                   ['Good-practice volumes', 'Oral 10 · s.c. 5 · i.p. 10 · i.v. 5 ml/kg']],
         note='Rats handled daily for a few days before a study are calmer, and their results vary less.',
         xp=['blood-collection-techniques', 'physostigmine-and-atropine-on-ach-drc-rat-ileum', 'oxytocin-bioassay-rat-uterus-interpolation',
             'serotonin-bioassay-rat-fundus-three-point', 'acetylcholine-four-point-bioassay-rat-ileum', 'pa2-value-schild-plot',
             'pa2-prazosin-rat-anococcygeus', 'catalepsy-and-stereotypy', 'analgesic-activity-tail-flick-analgesiometer',
             'anti-inflammatory-activity-carrageenan-paw-oedema', 'anti-ulcer-activity-pylorus-ligation', 'diuretic-activity-lipschitz-test',
             'drugs-on-blood-pressure-and-heart-rate', 'oral-glucose-tolerance-test', 'rat-ecg-effects-of-drugs',
             'radial-arm-maze-working-reference-memory', 'morris-water-maze-spatial-memory', 'pole-climbing-conditioned-avoidance',
             'antiallergic-mast-cell-stabilisation']),
    dict(key='guineapig', name='Guinea pig', sci='Cavia porcellus', accent='#d97706', yaw=4, rest=1,
         model=dict(src='../assets/models/guineapig.glb', yaw0=0, dir=1),
         views=['Front', 'Side', 'Rear', 'Side'], chips=[['Front', 0], ['Side', 1], ['Rear', 2]],
         pitch=[['Top (dorsal)', 4], ['Underside (ventral)', 5]],
         tag='The histamine-sensitive species: its ileum is the classic bioassay tissue.',
         strains=['Dunkin-Hartley', 'English short-haired'],
         stats=[['Body weight', '300–600 g', 'as used'], ['Lifespan', '4–8 years', ''], ['Gestation', '59–72 days', 'litter of 2–4'],
                ['Body temperature', '37.2–39.5 °C', ''], ['Heart rate', '230–380 /min', ''], ['Respiration', '40–100 /min', '']],
         features=['Cannot make its own vitamin C, so it needs it in the diet every day.',
                   'Very sensitive to histamine and to anaphylaxis: bronchospasm develops quickly.',
                   'Its ileum is quiet, with little spontaneous movement, and gives clean contractions to histamine and acetylcholine.',
                   'Young are born furred, with eyes open, after a long pregnancy.',
                   'Docile and rarely bites, but easily startled.'],
         uses=['Isolated ileum: histamine and acetylcholine bioassays, agonists and antagonists, pA2 and pD2',
               'Histamine aerosol bronchospasm: antihistamine and anti-asthma screens',
               'Skin sensitisation: the guinea pig maximisation test',
               'Anaphylaxis, and cough (citric acid) for antitussives'],
         handling=[['Pick up', 'One hand under the chest, the other supporting the hindquarters: it is heavy for its size.'],
                   ['Routes', 'Mostly oral, s.c. and i.p.; its veins are small and hard to reach.'],
                   ['Blood', 'Saphenous vein; cardiac puncture only under terminal anaesthesia.'],
                   ['Diet', 'Fresh vitamin C every day; without it, scurvy follows.']],
         note='Keep guinea pigs calm and handle them quietly: a startled animal may freeze or stampede around the cage.',
         xp=['agonists-antagonists-guinea-pig-ileum', 'histamine-bioassay-matching-method', 'histamine-bioassay-interpolation-and-bracketing',
             'three-point-bioassay', 'four-point-bioassay', 'pd2-value-guinea-pig-ileum']),
    dict(key='rabbit', name='Rabbit', sci='Oryctolagus cuniculus', accent='#e11d48', yaw=4, rest=1,
         model=dict(src='../assets/models/rabbit.glb', yaw0=0, dir=1),
         views=['Front', 'Side', 'Rear', 'Side'], chips=[['Front', 0], ['Side', 1], ['Rear', 2]],
         tag='Large ears and eyes make it the species for pupil, fever and blood-sugar tests.',
         strains=['New Zealand White'],
         stats=[['Body weight', '1.5–3.0 kg', 'as used'], ['Lifespan', '5–8 years', ''], ['Gestation', '30–33 days', 'litter of 4–10'],
                ['Body temperature', '38.5–40.0 °C', ''], ['Heart rate', '130–325 /min', ''], ['Respiration', '30–60 /min', '']],
         features=['Large marginal ear veins and a central ear artery: easy i.v. injection and blood sampling.',
                   'A large eye, without pigment in the albino: the pupil is easy to see and measure.',
                   'A steady fever response to pyrogens, the basis of the pyrogen test.',
                   'Cannot vomit; it re-eats its soft night faeces (caecotrophy).',
                   'Some rabbits carry atropinesterase in their blood and are resistant to atropine.'],
         uses=['Eye: mydriatics, miotics and surface local anaesthesia (corneal reflex)', 'Pyrogen test for injectable products',
               'Insulin and hypoglycaemic agents', 'Isolated jejunum with its spontaneous pendular movements',
               'Raising antibodies; skin and eye irritation tests, now largely replaced'],
         handling=[['Pick up', 'Grasp the loose skin over the shoulders and support the hindquarters; never lift by the ears.'],
                   ['Restraint', 'A rabbit box for ear-vein work.'],
                   ['I.v. route and blood', 'Marginal ear vein; arterial blood from the central ear artery.'],
                   ['Good-practice volumes', 'Oral 10 · s.c. 1 · i.p. 5 · i.v. 2 ml/kg']],
         note='A rabbit that kicks out unsupported can fracture its own spine: always support the hind legs.',
         xp=['spasmogens-spasmolytics-rabbit-jejunum', 'effects-of-drugs-on-rabbit-eye', 'local-anaesthetics',
             'insulin-hypoglycaemia-in-rabbits', 'test-for-pyrogens-rabbit-method']),
    dict(key='frog', name='Frog', sci='Hoplobatrachus tigerinus', accent='#16a34a', yaw=4, rest=1,
         model=dict(src='../assets/models/frog.glb', yaw0=0, dir=1),
         views=['Front', 'Side', 'Rear', 'Side'], chips=[['Front', 0], ['Side', 1], ['Rear', 2]],
         pitch=[['Top (dorsal)', 4], ['Underside (ventral)', 5]],
         tag='Cold-blooded tissues that keep working at room temperature.',
         strains=['Indian bullfrog (formerly Rana tigrina)'],
         stats=[['Body temperature', 'Ambient', 'cold-blooded'], ['Heart', '3 chambers', '2 atria, 1 ventricle'], ['Heart rate', '40–60 /min', 'at room temperature'],
                ['Saline', 'Frog Ringer', 'NaCl 6.5 g/L'], ['Bath', 'Room temperature', 'aerated, not heated'], ['Rectus abdominis', 'Nicotinic', 'slow contracture to ACh']],
         features=['Cold-blooded: isolated tissues survive for hours in frog Ringer at room temperature.',
                   "The isolated heart keeps beating on its own when perfused through Symes' cannula.",
                   'The rectus abdominis has nicotinic receptors and gives a slow contracture to acetylcholine.',
                   'The lining of the oesophagus is ciliated and moves particles towards the stomach.'],
         uses=['Acetylcholine dose–response on the rectus abdominis, with physostigmine and d-tubocurarine',
               'Isolated perfused heart: cardiac glycosides, adrenaline and acetylcholine',
               'Ciliary motility of the oesophagus', 'Isolated intestine: saline purgatives'],
         handling=[['Handling', 'With wet gloves: the skin is thin and absorbs chemicals.'],
                   ['Saline', 'Frog Ringer (NaCl 6.5 g/L), not a mammalian salt solution.'],
                   ['Temperature', 'Room temperature; do not warm the bath to 37 °C as for mammalian tissue.'],
                   ['Today', 'Many curricula now teach these experiments with simulations and recorded data.']],
         note='Frog experiments are a good example of replacement: the XPRISM benches reproduce them without using an animal.',
         xp=['ciliary-motility-of-frog-oesophagus', 'drc-of-acetylcholine-frog-rectus-abdominis', 'drugs-on-isolated-frog-heart',
             'saline-purgatives-frog-intestine']),
    dict(key='zebrafish', name='Zebrafish', sci='Danio rerio', accent='#0891b2', yaw=4, rest=1,
         model=dict(src='../assets/models/zebrafish.glb', yaw0=0, dir=1, elevation=6),
         views=['Front', 'Side', 'Rear', 'Side'], chips=[['Front', 0], ['Side', 1], ['Rear', 2]],
         pitch=[['Top (dorsal)', 4], ['Underside (ventral)', 5]],
         tag='A transparent embryo for fast toxicity and genetic screens.',
         strains=['AB', 'Tübingen (TU)', 'casper (see-through adults)'],
         stats=[['Adult length', '3–4 cm', ''], ['Lifespan', '2–3 years', 'up to 5 in the lab'], ['Eggs', '200–300', 'per female, per week'],
                ['Water temperature', '26–28.5 °C', ''], ['Light cycle', '14 h : 10 h', 'light : dark'], ['Heartbeat', 'From ~24 h', 'after fertilisation']],
         features=['Embryos are transparent and develop outside the mother, so organs can be watched as they form.',
                   'Major organs form within 2–3 days; larvae hatch at about 3 days.',
                   'About 70% of human genes have a zebrafish counterpart.',
                   'Hundreds of embryos from one pair suit high-throughput screens in multi-well plates.',
                   'Drugs are usually added to the water and absorbed through the skin and gills.'],
         uses=['Embryo toxicity (fish embryo acute toxicity test, OECD 236) and developmental toxicity',
               'Cardiotoxicity: heart rate and rhythm in larvae', 'Seizure models: PTZ in larvae',
               'Anxiety behaviour: the novel tank test', 'Genetic disease models: gene knockdown and knockout'],
         handling=[['Netting', 'Net gently and keep the fish out of water for only a few seconds.'],
                   ['Dosing', 'By immersion: the dose is the concentration in the water and the time of exposure.'],
                   ['Anaesthesia', 'Buffered tricaine (MS-222) in the tank water.'],
                   ['Housing', 'Clean, filtered water at 26–28.5 °C, with 14 h light and 10 h dark.']],
         note='In the EU, larvae count as protected animals only once they feed on their own, about 5 days after fertilisation, so earlier embryos serve as a replacement method.',
         xp=[]),
]
SHORT = {'mouse': 'Toxicity, analgesic, anticonvulsant and CNS screens', 'rat': 'Inflammation, ulcer, diuretics, memory, isolated tissues', 'guineapig': 'Ileum bioassays, bronchospasm, skin sensitisation', 'rabbit': 'Eye, pyrogen test, insulin, ear-vein dosing', 'frog': 'Rectus abdominis, isolated heart, oesophagus', 'zebrafish': 'Embryo toxicity, seizure and genetic models'}
for a in ANIMALS:
    a['short'] = SHORT[a['key']]
    for s in a['xp']:
        assert s in MODS, s
    n = a['yaw'] + len(a.get('pitch', []))
    a['n'] = n
    a['w'] = [WIDTHS[f"{a['key']}-{i}"] for i in range(n)]

# ------------------------------------------------------------------ worksheet and viva
SP = ['Mouse', 'Rat', 'Guinea pig', 'Rabbit', 'Frog', 'Zebrafish']
CONFIG = {
    'start': 'Use the Animal atlas tab for reference. Choose an answer for every item, then press "Check my answers".',
    'good': 'Good work. You can match each laboratory animal to its features, normal values, handling and uses.',
    'review': 'Review the items outlined in red, look the animal up again in the atlas, then check again.',
    'summary': [],
    'cases': [
        {'tab': 'Which animal?', 'title': 'Part 1: name the animal from its features', 'text': 'Each description fits one laboratory animal.', 'fields': [
            {'id': 'a', 'q': 'Has no gall bladder and cannot vomit; the usual species for paw oedema and pylorus ligation.', 'options': SP, 'key': 'Rat', 'why': 'The rat has no gall bladder and no vomiting reflex.'},
            {'id': 'b', 'q': 'Cannot make its own vitamin C and is very sensitive to histamine.', 'options': SP, 'key': 'Guinea pig', 'why': 'Guinea pigs need dietary vitamin C and respond strongly to histamine.'},
            {'id': 'c', 'q': 'Large ear veins, an easily seen pupil and a steady fever response.', 'options': SP, 'key': 'Rabbit', 'why': 'These are the features that make the rabbit the species for eye, pyrogen and i.v. work.'},
            {'id': 'd', 'q': 'Cold-blooded; its isolated heart keeps beating at room temperature in Ringer solution.', 'options': SP, 'key': 'Frog', 'why': 'Frog tissues work at room temperature without heating.'},
            {'id': 'e', 'q': 'Its transparent embryo has a beating heart about a day after fertilisation.', 'options': SP, 'key': 'Zebrafish', 'why': 'The zebrafish embryo is transparent and develops in days.'},
            {'id': 'f', 'q': 'The smallest common laboratory mammal, used in groups for LD50, writhing and anticonvulsant screens.', 'options': SP, 'key': 'Mouse', 'why': 'Mice are small and cheap, so large groups are practical.'},
        ]},
        {'tab': 'Choose the species', 'title': 'Part 2: choose the species for each test', 'text': 'Pick the animal normally used for each test.', 'fields': [
            {'id': 'p', 'q': 'Pyrogen test for an injection', 'options': SP, 'key': 'Rabbit', 'why': 'The rabbit gives a steady rise in body temperature to pyrogens.'},
            {'id': 'h', 'q': 'Histamine bioassay on the isolated ileum', 'options': SP, 'key': 'Guinea pig', 'why': 'Guinea pig ileum is quiet and very sensitive to histamine.'},
            {'id': 'c', 'q': 'Carrageenan-induced paw oedema', 'options': SP, 'key': 'Rat', 'why': 'The rat hind paw is the standard site for this model.'},
            {'id': 'w', 'q': 'Acetic acid writhing test', 'options': SP, 'key': 'Mouse', 'why': 'Writhing is counted in groups of mice.'},
            {'id': 'r', 'q': 'Acetylcholine contracture of the rectus abdominis', 'options': SP, 'key': 'Frog', 'why': 'The frog rectus abdominis has nicotinic receptors and contracts slowly to ACh.'},
            {'id': 'e', 'q': 'Fish embryo acute toxicity test (OECD 236)', 'options': SP, 'key': 'Zebrafish', 'why': 'The test uses zebrafish embryos.'},
        ]},
        {'tab': 'Normal values', 'title': 'Part 3: choose the normal value', 'text': 'Choose the value that is normal for each animal.', 'fields': [
            {'id': 'mw', 'q': 'Body weight of an adult laboratory mouse', 'options': ['2–4 g', '20–30 g', '200–300 g'], 'key': '20–30 g'},
            {'id': 'rg', 'q': 'Gestation of the rat', 'options': ['10–12 days', '21–23 days', '59–72 days'], 'key': '21–23 days'},
            {'id': 'gg', 'q': 'Gestation of the guinea pig', 'options': ['21–23 days', '30–33 days', '59–72 days'], 'key': '59–72 days', 'why': 'A long pregnancy: the young are born furred with eyes open.'},
            {'id': 'bt', 'q': 'Body temperature of the rabbit', 'options': ['35.0–36.5 °C', '38.5–40.0 °C', '41.5–43.0 °C'], 'key': '38.5–40.0 °C'},
            {'id': 'zt', 'q': 'Water temperature for zebrafish', 'options': ['10–14 °C', '26–28.5 °C', '35–37 °C'], 'key': '26–28.5 °C'},
        ]},
        {'tab': 'Handling and routes', 'title': 'Part 4: handle and dose correctly', 'text': 'Choose the correct practice.', 'fields': [
            {'id': 'iv', 'q': 'Intravenous injection in a rabbit', 'options': ['Marginal ear vein', 'Lateral tail vein', 'Dorsal foot vein'], 'key': 'Marginal ear vein'},
            {'id': 'tv', 'q': 'Intravenous injection in a mouse or rat', 'options': ['Marginal ear vein', 'Lateral tail vein', 'Dorsal foot vein'], 'key': 'Lateral tail vein'},
            {'id': 'lr', 'q': 'Lifting a rabbit', 'options': ['By the ears', 'By the scruff, with the hindquarters supported', 'By the hind legs'], 'key': 'By the scruff, with the hindquarters supported', 'why': 'An unsupported rabbit can kick and fracture its spine; the ears must never be used.'},
            {'id': 'lm', 'q': 'Picking up a mouse', 'options': ['By the tip of the tail, held in the air', 'By the base of the tail onto a surface, then scruffed', 'By the ears'], 'key': 'By the base of the tail onto a surface, then scruffed'},
            {'id': 'zd', 'q': 'Giving a drug to zebrafish larvae', 'options': ['Dissolved in the water they swim in', 'Into the tail vein', 'By oral gavage'], 'key': 'Dissolved in the water they swim in', 'why': 'Larvae absorb drugs from the water through the skin and gills.'},
        ]},
    ],
}
QUIZ = [
    {'q': 'Which laboratory animal has no gall bladder?', 'o': ['Mouse', 'Rat', 'Guinea pig', 'Rabbit'], 'a': 1, 'e': 'In the rat, bile flows continuously into the duodenum.'},
    {'q': 'Guinea pigs must receive which vitamin in their diet?', 'o': ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin K'], 'a': 2, 'e': 'Like humans, guinea pigs cannot make vitamin C.'},
    {'q': 'The pyrogen test is done in:', 'o': ['Mice', 'Rats', 'Rabbits', 'Frogs'], 'a': 2, 'e': 'Rabbits show a steady fever response to pyrogens.'},
    {'q': 'Intravenous injections in the rabbit are given into the:', 'o': ['Lateral tail vein', 'Marginal ear vein', 'Femoral vein', 'Jugular vein through the skin'], 'a': 1},
    {'q': 'The isolated tissue most used for the histamine bioassay is:', 'o': ['Rat uterus', 'Frog rectus abdominis', 'Guinea pig ileum', 'Rabbit jejunum'], 'a': 2, 'e': 'Guinea pig ileum is quiet and very sensitive to histamine.'},
    {'q': 'Which of these animals cannot vomit?', 'o': ['Rat', 'Dog', 'Cat', 'Ferret'], 'a': 0, 'e': 'Rats (and rabbits) have no vomiting reflex, so they are not used for emesis studies.'},
    {'q': 'Zebrafish embryos are useful in drug screening because they are:', 'o': ['Large and slow to develop', 'Transparent and develop within days', 'Warm-blooded', 'Born live in small numbers'], 'a': 1},
    {'q': 'Frog tissues can be studied at room temperature because the frog is:', 'o': ['Warm-blooded', 'Cold-blooded', 'Nocturnal', 'Herbivorous'], 'a': 1},
    {'q': 'The normal body temperature of a rabbit is about:', 'o': ['35–36 °C', '36.5–37.5 °C', '38.5–40 °C', '42–43 °C'], 'a': 2},
    {'q': 'The correct way to lift a rabbit is:', 'o': ['By the ears', 'By the scruff, with the hindquarters supported', 'By the tail', 'By the hind legs'], 'a': 1, 'e': 'Never lift a rabbit by its ears; always support the hind legs.'},
]

# ------------------------------------------------------------------ page pieces
head_end = src.index('  </style>')
head = src[:head_end]
head = re.sub(r'<title>[^<]*</title>', f'<title>Exp {NO}: {TITLE} • XPRISM</title>', head)
head = re.sub(r'<meta name="description" content="[^"]*">',
              '<meta name="description" content="Turn the common laboratory animals through 360° and learn each species\' features, normal values, handling and uses in pharmacology.">', head)

ATLAS_CSS = r'''
    /* ---------- animal atlas: 3D carousel, turntable and info card ---------- */
    .atlas { display: flex; flex-direction: column; gap: 14px; }
    .atlas.hidden { display: none; }
    .at-stage { --acc: #8b5cf6; position: relative; height: clamp(360px, 52vh, 470px); border-radius: 22px; overflow: hidden; user-select: none; -webkit-user-select: none; touch-action: pan-y;
      background: radial-gradient(120% 95% at 50% 0%, #1d3473 0%, #0b1736 46%, #050b1d 100%); box-shadow: 0 24px 50px -24px rgba(2,6,23,.65), inset 0 1px 0 rgba(255,255,255,.07); }
    .at-glow { position: absolute; width: 620px; height: 620px; left: 50%; top: 44%; transform: translate(-50%, -50%); background: radial-gradient(circle, var(--acc) 0%, transparent 60%); opacity: .3; filter: blur(34px); transition: background .7s; pointer-events: none; }
    .at-floor { position: absolute; left: -20%; right: -20%; bottom: -46%; height: 78%; transform: perspective(520px) rotateX(72deg); transform-origin: 50% 0; pointer-events: none;
      background: radial-gradient(ellipse at 50% 18%, rgba(148,197,255,.16), transparent 58%), repeating-linear-gradient(90deg, rgba(148,163,184,.10) 0 1px, transparent 1px 64px), repeating-linear-gradient(0deg, rgba(148,163,184,.10) 0 1px, transparent 1px 64px);
      -webkit-mask-image: linear-gradient(to bottom, #000 0%, transparent 85%); mask-image: linear-gradient(to bottom, #000 0%, transparent 85%); }
    .at-scene { position: absolute; inset: 0; perspective: 1500px; perspective-origin: 50% 35%; }
    .at-ring { position: absolute; left: 50%; top: var(--top, 40px); width: 0; height: 0; transform-style: preserve-3d; transition: transform 1s cubic-bezier(.2,.8,.2,1); }
    .at-pod { position: absolute; width: var(--pw); height: var(--ph); left: calc(var(--pw) / -2); top: 0; transform-style: preserve-3d; transition: opacity .7s, filter .7s; border-radius: 24px; }
    .at-pod .card { position: absolute; inset: 0; border-radius: 24px; background: linear-gradient(165deg, rgba(255,255,255,.11), rgba(255,255,255,.025) 55%, rgba(255,255,255,.05)); border: 1px solid rgba(255,255,255,.13); box-shadow: 0 30px 60px -32px rgba(0,0,0,.85); transition: box-shadow .5s, border-color .5s; }
    .at-pod.on .card { border-color: color-mix(in srgb, var(--acc) 65%, #fff); box-shadow: 0 0 0 1px color-mix(in srgb, var(--acc) 70%, transparent), 0 0 46px -8px var(--acc), 0 30px 60px -32px rgba(0,0,0,.85); }
    .at-view { position: absolute; left: 10px; right: 10px; top: 10px; bottom: 54px; }
    .at-pod.on .at-view { cursor: grab; } .at-pod.on.drag .at-view { cursor: grabbing; }
    .at-turn { position: absolute; inset: 0; transform-origin: 50% 88%; will-change: transform; }
    .at-turn img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0; pointer-events: none; -webkit-user-drag: none; filter: drop-shadow(0 10px 14px rgba(0,0,0,.35)); }
    .at-3d { position: absolute; inset: -6% -4% 0; pointer-events: none; }
    .at-pod.has3d .at-life img { visibility: hidden; }
    .at-life { position: absolute; inset: 0; transform-origin: 50% 88%; will-change: transform; }
    .at-bub { position: absolute; bottom: 22%; width: var(--s); height: var(--s); border-radius: 50%; border: 1px solid rgba(186,230,253,.75); background: radial-gradient(circle at 32% 30%, rgba(255,255,255,.9), rgba(186,230,253,.18) 45%, transparent 70%); opacity: 0; animation: atBub var(--d) linear var(--w) infinite; pointer-events: none; }
    @keyframes atBub { 0% { transform: translate(0, 0); opacity: 0; } 12% { opacity: .9; } 50% { transform: translate(6px, -140px); } 85% { opacity: .55; } 100% { transform: translate(-4px, -280px); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .at-bub { display: none; } }
    .at-turn img.pitch-in { animation: atFlip .55s cubic-bezier(.2,.8,.2,1); }
    @keyframes atFlip { from { transform: perspective(700px) rotateX(70deg) scale(.92); opacity: 0; } to { transform: none; opacity: 1; } }
    .at-shadow { position: absolute; left: 50%; bottom: 6.5%; width: 60%; height: 28px; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(ellipse at center, rgba(0,0,0,.6), transparent 70%); }
    .at-label { position: absolute; left: 0; right: 0; bottom: 14px; text-align: center; color: #e2e8f0; white-space: nowrap; }
    .at-label b { font-size: 15px; font-weight: 700; letter-spacing: .01em; } .at-label i { color: #94a3b8; font-size: 12px; margin-left: 6px; }
    .at-pod.on .at-label b { color: #fff; }
    .at-hud { position: absolute; z-index: 3; display: flex; align-items: center; gap: 8px; color: #cbd5e1; font-size: 11.5px; }
    .at-hud.tl { left: 14px; top: 12px; } .at-hud.tr { right: 14px; top: 12px; } .at-hud.bl { left: 14px; bottom: 12px; } .at-hud.br { right: 14px; bottom: 12px; }
    .at-glass { background: rgba(15,23,42,.55); border: 1px solid rgba(255,255,255,.12); border-radius: 999px; padding: 5px 11px; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
    .at-pill b { color: #fff; }
    @media (max-width: 640px) { .at-hud.tr { display: none; } .at-nav { width: 36px; height: 36px; } }
    .at-nav { position: absolute; z-index: 3; top: 50%; transform: translateY(-50%); width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-size: 22px; line-height: 1; color: #fff; cursor: pointer;
      background: rgba(15,23,42,.55); border: 1px solid rgba(255,255,255,.16); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); transition: background .2s, transform .2s; }
    .at-nav:hover { background: rgba(30,41,59,.85); transform: translateY(-50%) scale(1.06); } .at-nav.prev { left: 12px; } .at-nav.next { right: 12px; }
    .at-dial { width: 34px; height: 34px; }
    .at-btn { font-size: 11.5px; font-weight: 600; color: #e2e8f0; background: rgba(15,23,42,.55); border: 1px solid rgba(255,255,255,.14); border-radius: 999px; padding: 5px 11px; cursor: pointer; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
    .at-btn:hover { border-color: rgba(255,255,255,.35); } .at-btn.on { background: var(--acc); border-color: transparent; color: #fff; }
    .at-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    .at-chips { display: flex; flex-wrap: wrap; gap: 6px; flex: 1 1 auto; }
    .at-chip { display: inline-flex; align-items: center; gap: 7px; padding: 4px 12px 4px 4px; border-radius: 999px; border: 1px solid #e2e8f0; background: #fff; font-size: 12.5px; font-weight: 600; color: #334155; cursor: pointer; transition: all .2s; }
    .at-chip img { width: 30px; height: 30px; border-radius: 50%; object-fit: cover; background: #eef2f7; }
    .at-chip:hover { border-color: #94a3b8; } .at-chip.on { background: var(--acc); border-color: var(--acc); color: #fff; box-shadow: 0 6px 16px -8px var(--acc); }
    .at-chip .ok { font-size: 10px; color: #10b981; } .at-chip.on .ok { color: #fff; }
    .at-views { display: flex; flex-wrap: wrap; gap: 6px; flex: 0 1 auto; justify-content: flex-end; }
    .at-vbtn { font-size: 12px; font-weight: 600; padding: 5px 11px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer; }
    .at-vbtn:hover { border-color: var(--acc); } .at-vbtn.on { background: #0a1f44; border-color: #0a1f44; color: #fff; }
    .ac { --acc: #8b5cf6; background: #fff; border: 1px solid #e2e8f0; border-radius: 22px; overflow: hidden; box-shadow: 0 12px 30px -22px rgba(15,23,42,.45); }
    .ac.swap .ac-in { animation: acIn .5s cubic-bezier(.2,.8,.2,1); }
    @keyframes acIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    .ac-head { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: flex-start; padding: 20px 22px 16px;
      background: linear-gradient(115deg, color-mix(in srgb, var(--acc) 15%, #fff) 0%, #fff 62%); border-bottom: 1px solid #eef2f7; }
    .ac-kick { font-size: 10.5px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: color-mix(in srgb, var(--acc) 80%, #0f172a); }
    .ac-head h2 { font-size: 26px; font-weight: 800; color: #0a1f44; line-height: 1.15; margin-top: 2px; }
    .ac-head h2 i { font-size: 15px; font-weight: 500; color: #64748b; margin-left: 8px; }
    .ac-tag { font-size: 13.5px; color: #334155; margin-top: 4px; max-width: 640px; }
    .ac-str { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .ac-str span { font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 999px; background: #fff; border: 1px solid color-mix(in srgb, var(--acc) 35%, #e2e8f0); color: #334155; }
    .ac-head > div:first-child { flex: 1 1 420px; min-width: 0; } .ac-badge { text-align: right; flex: 0 0 auto; } .ac-badge b { display: block; font-size: 34px; font-weight: 800; line-height: 1; color: var(--acc); } .ac-badge span { font-size: 11px; color: #64748b; }
    .ac-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; padding: 16px 22px; }
    @media (max-width: 1000px) { .ac-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    .ac-stat { border-radius: 14px; padding: 10px 12px; background: #f8fafc; border: 1px solid #eef2f7; position: relative; overflow: hidden; }
    .ac-stat::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--acc); opacity: .8; }
    .ac-stat .k { font-size: 10px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #64748b; }
    .ac-stat .v { font-size: 16px; font-weight: 800; color: #0a1f44; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .ac-stat .s { font-size: 10.5px; color: #64748b; }
    .ac-grid { display: grid; grid-template-columns: 1.05fr 1fr 1fr; gap: 0; border-top: 1px solid #eef2f7; }
    @media (max-width: 1000px) { .ac-grid { grid-template-columns: 1fr; } }
    .ac-grid section { padding: 16px 22px; } .ac-grid section + section { border-left: 1px solid #eef2f7; }
    @media (max-width: 1000px) { .ac-grid section + section { border-left: 0; border-top: 1px solid #eef2f7; } }
    .ac-grid h3 { font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: #475569; margin-bottom: 8px; display: flex; align-items: center; gap: 7px; }
    .ac-grid h3::before { content: ''; width: 8px; height: 8px; border-radius: 3px; background: var(--acc); }
    .ac-grid ul { list-style: none; margin: 0; padding: 0; } .ac-grid li { position: relative; padding: 4px 0 4px 16px; font-size: 13px; color: #1e293b; line-height: 1.5; }
    .ac-grid li::before { content: ''; position: absolute; left: 2px; top: 11px; width: 6px; height: 6px; border-radius: 50%; background: color-mix(in srgb, var(--acc) 70%, #fff); }
    .ac-dl div { padding: 5px 0; border-top: 1px dashed #e2e8f0; font-size: 12.5px; color: #1e293b; line-height: 1.45; } .ac-dl div:first-child { border-top: 0; }
    .ac-dl b { display: block; font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; color: #64748b; }
    .ac-xp { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .ac-xp a { font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 8px; color: color-mix(in srgb, var(--acc) 75%, #0f172a); background: color-mix(in srgb, var(--acc) 9%, #fff); border: 1px solid color-mix(in srgb, var(--acc) 30%, #fff); text-decoration: none; }
    .ac-xp a:hover { background: color-mix(in srgb, var(--acc) 18%, #fff); }
    .ac-xp .none { font-size: 12px; color: #64748b; }
    .ac-note { margin: 0 22px 18px; padding: 10px 14px; border-radius: 12px; background: #fffbeb; border: 1px solid #fde68a; color: #78350f; font-size: 12.5px; line-height: 1.5; }
    .ac-note b { color: #92400e; }
    .cmp td, .cmp th { white-space: nowrap; }
    /* theme.css turns the panels after the first into a grid of cards; the atlas bar and card are full-width rows */
    body #viewExperiment.atlas > .at-bar { display: flex !important; }
    body #viewExperiment.atlas > .ac { display: block !important; }
    @media print { #viewWorksheet { display: none !important; } }
'''
head = head + ATLAS_CSS + src[head_end:src.index('<body')]

body_start = src.index('<body')
sub_start = src.index('  <!-- SUB-HEADER')
header = src[body_start:sub_start]
header = re.sub(r'\s*<span class="text-\[10px\] uppercase font-bold bg-indigo-100[^>]*>M\.Pharm</span>', '', header)
header = re.sub(r'(?:<(a|span) class="site-nav-btn"[^>]*>[‹›]</\1>)+',
                '<span class="site-nav-btn" aria-disabled="true">‹</span><span class="site-nav-btn" aria-disabled="true">›</span>', header, count=1)
header = re.sub(r'>Exp #[0-9]+<', f'>Exp #{NO}<', header)
assert f'>Exp #{NO}<' in header

modal_viva = src[src.index('  <!-- MODAL: VIVA'):src.index('  <!-- MODAL: RESULTS')].replace('Animal Ethics: Viva-Voce', 'Laboratory Animals: Viva-Voce')
modal_res = src[src.index('  <!-- MODAL: RESULTS'):src.index('  <script>')]
s0 = src.index('  <script>')
shared = src[s0:src.index('  </script>', s0) + len('  </script>')]
old_map = "const map = { task: ['viewTask', 'tabTask'], experiment: ['viewExperiment', 'tabExperiment'], observation: ['viewObservation', 'tabObservation'] };"
assert old_map in shared
shared = shared.replace(old_map, "const map = { task: ['viewTask', 'tabTask'], experiment: ['viewExperiment', 'tabExperiment'], worksheet: ['viewWorksheet', 'tabWorksheet'], observation: ['viewObservation', 'tabObservation'] };")
shared = shared.replace("      if (tabId === 'observation') renderObservation();", "      if (tabId === 'observation') renderObservation();\n      if (tabId === 'experiment') atLayout();")
assert 'atLayout' in shared

e0 = src.index('    // =====================================================================\n    // XPRISM case worksheet')
e1 = src.index('    function init()', e0)
engine = src[e0:e1]
engine = engine.replace('function renderObservation()', 'function renderWorksheetObs()').replace('function buildResults()', 'function buildWorksheetResults()')
assert 'function renderWorksheetObs()' in engine and 'function buildWorksheetResults()' in engine

page = f'''{head}<body class="min-h-screen flex flex-col bg-slate-100 overflow-x-hidden">
{header[header.index('>') + 1:]}  <!-- SUB-HEADER / VIEW TABS -->

  <div id="subHeader" class="site-subheader bg-slate-800 text-white px-4 md:px-6 py-2 flex flex-wrap items-center justify-between gap-3 shadow shrink-0">
    <div class="text-sm font-semibold tracking-wide flex items-center space-x-2 min-w-0">
      <span class="text-teal-400 font-mono text-xs px-1.5 py-0.5 rounded bg-teal-950/80 border border-teal-500/40 shrink-0">MODULE {NO}</span>
      <span>Examination {NO}: {EXAM}</span>
    </div>
    <div class="flex items-center space-x-1.5 bg-slate-900/80 p-1 rounded-lg border border-slate-700" role="tablist">
      <button id="tabTask" onclick="switchTab('task')" class="px-3.5 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-white transition">Task Description</button>
      <button id="tabExperiment" onclick="switchTab('experiment')" class="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-teal-500 text-white shadow transition">Animal Atlas</button>
      <button id="tabWorksheet" onclick="switchTab('worksheet')" class="px-3.5 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-white transition">Worksheet</button>
      <button id="tabObservation" onclick="switchTab('observation')" class="px-3.5 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-white transition">Observation Sheet</button>
    </div>
  </div>

  <main class="flex-1 max-w-7xl w-full mx-auto p-4 md:p-5 flex flex-col min-h-0">

    <!-- TAB 1: TASK DESCRIPTION -->
    <div id="viewTask" class="hidden flex-1 bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between overflow-y-auto">
      <div class="max-w-5xl space-y-6">
        <div class="border-b pb-4">
          <div class="inline-block px-2.5 py-1 rounded bg-teal-50 text-teal-800 text-xs font-bold font-mono mb-2">OBJECTIVE</div>
          <h2 class="text-xl font-bold text-slate-900">{TITLE}</h2>
          <p class="text-sm text-slate-600 mt-2 leading-relaxed">Each laboratory animal is chosen for a reason: its size, its physiology or a tissue that responds in a useful way. In the atlas you turn the mouse, rat, rabbit and zebrafish through 360°, and look at the guinea pig and frog, then read what each species is like, its normal values, how it is handled and dosed, and which tests use it. Then you show what you learned in the worksheet and the viva.</p>
        </div>
        <div class="grid md:grid-cols-3 gap-4">
          <div class="p-4 rounded-xl bg-sky-50/70 border border-sky-100 space-y-2"><h3 class="text-sm font-bold text-sky-950">What you will do</h3><p class="text-xs text-slate-600 leading-relaxed">Open each of the six animals in the atlas. Drag an animal to turn it and see it from every side; its info card shows its features, normal values, handling and uses. Then complete the four-part worksheet and answer the viva.</p></div>
          <div class="p-4 rounded-xl bg-amber-50/70 border border-amber-100 space-y-2"><h3 class="text-sm font-bold text-amber-950">Why the species matters</h3><p class="text-xs text-slate-600 leading-relaxed">A test works only in a species that responds the right way: the guinea pig ileum to histamine, the rabbit to pyrogens, the frog rectus abdominis to acetylcholine. Choosing the wrong species wastes animals and gives misleading results.</p></div>
          <div class="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100 space-y-2"><h3 class="text-sm font-bold text-emerald-950">The 3Rs</h3><p class="text-xs text-slate-600 leading-relaxed">Replace animals where a valid method exists, reduce the number used, and refine handling and procedures to limit distress. This atlas and the XPRISM benches let you learn the animals before, or instead of, working with live ones.</p></div>
        </div>
      </div>
      <div class="pt-6 border-t flex justify-end mt-6"><button onclick="switchTab('experiment')" class="px-6 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow transition">Open the Animal Atlas</button></div>
    </div>

    <!-- TAB 2: ANIMAL ATLAS -->
    <div id="viewExperiment" class="atlas">
      <div class="at-stage" id="atStage">
        <div class="at-glow"></div>
        <div class="at-floor"></div>
        <div class="at-scene"><div class="at-ring" id="atRing"></div></div>
        <div class="at-hud tl"><span class="at-glass at-pill" id="atProgress"></span></div>
        <div class="at-hud tr"><span class="at-glass" id="atHint">Drag the animal to turn it • ← → to change animal</span></div>
        <div class="at-hud bl"><span class="at-glass" style="display:flex;align-items:center;gap:8px;padding:4px 12px 4px 5px">
          <svg class="at-dial" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.25)"/><g id="atNeedle"><line x1="20" y1="20" x2="20" y2="6" stroke="var(--acc)" stroke-width="3" stroke-linecap="round"/></g><circle cx="20" cy="20" r="3" fill="#fff"/></svg>
          <span><b id="atAngle" class="mono" style="color:#fff">0°</b> <span id="atViewName"></span></span></span></div>
        <div class="at-hud br" id="atTools"></div>
        <button class="at-nav prev" type="button" aria-label="Previous animal" onclick="atGo(-1)">‹</button>
        <button class="at-nav next" type="button" aria-label="Next animal" onclick="atGo(1)">›</button>
      </div>
      <div class="at-bar"><div class="at-chips" id="atChips"></div><div class="at-views" id="atViews"></div></div>
      <div class="ac" id="atCard"></div>
    </div>

    <!-- TAB 3: WORKSHEET -->
    <div id="viewWorksheet" class="xb-wrap hidden">
      <div class="xb-main">
        <div class="xb-bar"><div class="xb-st" id="caseTabs" style="flex-wrap:wrap"></div></div>
        <div id="caseBody" style="padding:14px 16px"></div>
        <div class="xb-fb" id="actionFeedback"><div style="display:flex;align-items:center;gap:8px"><span id="feedbackIcon" style="color:#2dd4bf;font-weight:700">ℹ</span><span id="feedbackText">Ready.</span></div></div>
      </div>
      <aside class="xb-side">
        <div class="xb-now" id="progressBox"></div>
        <details class="xb-card xb-man" open><summary>Quick reference</summary>
          <table>
            <tr><td>Answers</td><td class="mono">in the Animal Atlas info cards</td></tr>
            <tr><td>Species</td><td class="mono">mouse, rat, guinea pig, rabbit, frog, zebrafish</td></tr>
            <tr><td>Normal values</td><td class="mono">the six tiles on each card</td></tr>
            <tr><td>Handling and routes</td><td class="mono">"Handling and dosing" column</td></tr>
          </table>
        </details>
        <div style="padding-top:2px;display:flex;flex-direction:column;gap:6px">
          <button class="xb-btn" onclick="submitEvaluation()">Check my answers</button>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="xb-btn sec" onclick="switchTab('experiment')">← Animal atlas</button>
            <button class="xb-btn sec" onclick="switchTab('observation')">Observation sheet →</button>
            <button class="xb-btn sec" onclick="if(confirm('Clear all your answers?')) newWorksheet()">Restart</button>
          </div>
        </div>
      </aside>
    </div>
    <div id="speedBtns" hidden></div>

    <!-- TAB 4: OBSERVATION SHEET -->
    <div id="viewObservation" class="hidden flex-1 bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between overflow-y-auto">
      <div class="space-y-6">
        <div class="border-b pb-4"><h2 class="text-xl font-bold text-slate-900">Observation Table: Laboratory Animals</h2><p class="text-xs text-slate-500">Values are typical ranges for teaching • the atlas and worksheet columns come from your work</p></div>
        <div><div class="text-[10px] text-slate-500 uppercase font-semibold font-mono mb-1.5">Animals explored in the atlas</div><div class="border border-slate-200 rounded-xl overflow-x-auto shadow-sm" id="atlasBox"></div></div>
        <div><div class="text-[10px] text-slate-500 uppercase font-semibold font-mono mb-1.5">Worksheet</div><div class="border border-slate-200 rounded-xl overflow-x-auto shadow-sm" id="rawBox"></div></div>
        <div><div class="text-[10px] text-slate-500 uppercase font-semibold font-mono mb-1.5">Species comparison</div><div class="border border-slate-200 rounded-xl overflow-x-auto shadow-sm cmp" id="cmpBox"></div></div>
        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"><div class="text-[10px] text-slate-500 uppercase font-semibold font-mono">Result</div><div id="lblInference" class="text-sm font-bold text-slate-800">Pending</div><p id="lblInferenceDetail" class="text-[11px] text-slate-600 leading-relaxed"></p></div>
      </div>
      <div class="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 mt-6 no-print">
        <div class="text-xs text-slate-500 font-mono">XPRISM • {TITLE}</div>
        <div class="flex items-center space-x-3">
          <button onclick="openModal('modalQuestions')" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow transition">Answer Viva Questions</button>
          <button onclick="openResultsModal()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow transition">Results &amp; Summary</button>
          <button onclick="window.print()" class="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg shadow transition">Print Report</button>
        </div>
      </div>
    </div>

  </main>

  <footer class="site-footer no-print border-t border-slate-200 bg-white shrink-0">
    <div class="max-w-7xl mx-auto px-6 py-3 text-xs text-slate-500 font-mono flex justify-between flex-wrap gap-2">
      <span>XPRISM • Exp #{NO} • © 2026 Aaron Innovations</span>
      <span>Simulations are teaching aids that reduce animal use, in line with CCSEA 3Rs guidance. • <a href="../index.html" class="text-teal-700 hover:underline">All experiments</a></span>
    </div>
  </footer>

{modal_viva}{modal_res}{shared}
  <script>
    const CONFIG = {json.dumps(CONFIG, ensure_ascii=False)};
    const QUIZ = {json.dumps(QUIZ, ensure_ascii=False)};
    const ANIMALS = {json.dumps(ANIMALS, ensure_ascii=False)};
    const XP = {json.dumps({s: MODS[s] for a in ANIMALS for s in a['xp']}, ensure_ascii=False)};
{engine}
    // =====================================================================
    // Animal atlas: a 3D carousel of the animals; the one in front turns through its photographed views.
    // =====================================================================
    const N = ANIMALS.length, IMG = k => `../assets/img/animals/atlas/${{k}}.webp`;
    const AT = {{ cur: 0, ring: 0, auto: false, drag: null, seen: {{}}, turned: {{}}, st: {{}}, pw: 480 }};
    const stepOf = a => 360 / a.yaw;
    const stOf = a => AT.st[a.key] || (AT.st[a.key] = {{ th: a.rest * stepOf(a), vel: 0, tilt: 0, pitch: null, target: null, moved: 0 }});
    const pods = () => [...$('atRing').children];
    const ring = (i, n = N) => ((i % n) + n) % n;
    function atBuild() {{
      $('atRing').innerHTML = ANIMALS.map((a, i) => `<div class="at-pod" data-i="${{i}}" style="--acc:${{a.accent}}"><div class="card"></div>
        <div class="at-view"><div class="at-shadow"></div><div class="at-turn"><div class="at-life">${{a.key === 'zebrafish' ? BUBBLES : ''}}${{Array.from({{ length: a.n }}, (_, f) => `<img src="${{IMG(a.key + '-' + f)}}" alt="${{f === a.rest ? a.name : ''}}" draggable="false"${{f === a.rest ? '' : ' loading="lazy"'}}>`).join('')}}</div>${{a.model ? '<div class="at-3d"></div>' : ''}}</div></div>
        <div class="at-label"><b>${{a.name}}</b><i>${{a.sci}}</i></div></div>`).join('');
      $('atChips').innerHTML = ANIMALS.map((a, i) => `<button type="button" class="at-chip" style="--acc:${{a.accent}}" onclick="atSelect(${{i}})"><img src="${{IMG(a.key + '-' + a.rest)}}" alt="">${{a.name}}<span class="ok" id="atOk${{i}}"></span></button>`).join('');
      pods().forEach((p, i) => p.querySelectorAll('img').forEach((im, f) => {{ im.style.opacity = f === ANIMALS[i].rest ? 1 : 0; }}));
      atLayout(); atSelect(0, true);
    }}
    function atLayout() {{
      const st = $('atStage'); if (!st || !st.clientWidth) return;
      const W = st.clientWidth, H = st.clientHeight;
      AT.pw = Math.round(Math.max(250, Math.min(560, W * 0.5, (H - 70) / 0.62 * 1.0)));
      const ph = Math.round(AT.pw * 0.6) + 60;
      AT.R = Math.round(AT.pw / 2 / Math.tan(Math.PI / N) + 60);
      const r = $('atRing'); r.style.setProperty('--pw', AT.pw + 'px'); r.style.setProperty('--ph', ph + 'px'); r.style.setProperty('--top', Math.max(26, (H - ph) / 2 - 6) + 'px');
      pods().forEach((p, i) => {{ p.style.transform = `rotateY(${{i * 360 / N}}deg) translateZ(${{AT.R}}px)`; }});
      r.style.transform = `translateZ(${{-AT.R}}px) rotateY(${{AT.ring}}deg)`;
    }}
    function atSelect(i, first) {{
      const prev = AT.cur;
      let d = ring(i - prev); if (d > N / 2) d -= N;
      AT.ring -= d * 360 / N; AT.cur = ring(i);
      $('atRing').style.transform = `translateZ(${{-AT.R}}px) rotateY(${{AT.ring}}deg)`;
      if (!first && prev !== AT.cur) restPod(prev);
      const a = ANIMALS[AT.cur];
      $('atStage').style.setProperty('--acc', a.accent);
      pods().forEach((p, k) => {{
        let dd = Math.abs(ring(k - AT.cur)); dd = Math.min(dd, N - dd);
        p.classList.toggle('on', dd === 0);
        p.style.opacity = [1, .6, .07, 0][dd]; p.style.filter = dd ? `brightness(.72) saturate(.85) blur(${{dd > 1 ? 2 : .4}}px)` : 'none';
        p.style.pointerEvents = dd <= 1 ? 'auto' : 'none';
      }});
      [...$('atChips').children].forEach((c, k) => c.classList.toggle('on', k === AT.cur));
      AT.seen[a.key] = true; AT.auto = false;
      renderTools(); renderViews(); renderCard(a); atProgress();
      atModel(AT.cur); m3dActive();
      clearTimeout(AT.m3dNext); AT.m3dNext = setTimeout(() => {{ atModel(ring(AT.cur + 1)); atModel(ring(AT.cur - 1)); }}, 1200);
      if (!first) beep('tick');
    }}
    const atGo = d => atSelect(AT.cur + d);
    // ---- a real 3D model where the atlas has one (the frog): loaded the first time the animal comes to the front.
    // The turntable still drives it, so the dial, the view buttons and the drag work as for the photographs.
    AT.m3d = {{}}; let M3D = null;
    const m3dYaw = (a, th) => (a.model.yaw0 + a.model.dir * th) * Math.PI / 180;
    function atModel(i) {{
      const a = ANIMALS[i], p = pods()[i];
      if (!a.model || !p || p.dataset.m3d) return;
      p.dataset.m3d = '1';
      M3D = M3D || new Promise((ok, no) => {{
        if (window.Model3D) return ok();
        const sc = document.createElement('script'); sc.src = '../assets/js/vendor/model3d.min.js?v={M3D_V}'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc);
      }});
      const {{ src, yaw0, dir, ...opts }} = a.model;
      M3D.then(() => Model3D.mount(p.querySelector('.at-3d'), src, {{ rim: a.accent, ...opts }}))
        .then(v => {{ AT.m3d[a.key] = v; v.setYaw(m3dYaw(a, i === AT.cur ? stOf(a).th : a.rest * stepOf(a))); p.classList.add('has3d'); m3dActive(); }})
        .catch(e => {{ delete p.dataset.m3d; console.warn('3D model unavailable; showing the photographs.', e); }});
    }}
    function m3dActive() {{    // render only the front model and its two neighbours
      pods().forEach((p, k) => {{ const m = AT.m3d[ANIMALS[k].key]; if (m) {{ let dd = Math.abs(ring(k - AT.cur)); m.setActive(Math.min(dd, N - dd) <= 1); }} }});
    }}
    function restPod(i) {{
      const a = ANIMALS[i], p = pods()[i]; if (!p) return;
      const m = AT.m3d[a.key]; if (m) {{ m.setYaw(m3dYaw(a, a.rest * stepOf(a))); m.setPitch(0); }}
      p.querySelectorAll('img').forEach((im, f) => {{ im.style.opacity = f === a.rest ? 1 : 0; im.classList.remove('pitch-in'); }});
      p.querySelector('.at-turn').style.transform = '';
      p.querySelector('.at-shadow').style.width = (24 + 60 * Math.min(1, a.w[a.rest])) + '%';
    }}
    function renderTools() {{
      const a = ANIMALS[AT.cur];
      $('atTools').innerHTML = a.yaw > 1 ? `<button type="button" class="at-btn ${{AT.auto ? 'on' : ''}}" onclick="atAuto()">${{AT.auto ? '❚❚ Stop turning' : '⟳ Auto-turn'}}</button>` : `<span class="at-glass">One photographed view • drag to tilt</span>`;
      $('atHint').textContent = a.yaw > 1 ? 'Drag the animal to turn it • ← → to change animal' : 'Drag to tilt • ← → to change animal';
    }}
    function renderViews() {{
      const a = ANIMALS[AT.cur], s = stOf(a);
      const cur = s.pitch !== null ? -1 : Math.round(ring(s.th / stepOf(a), 360 / stepOf(a))) % a.yaw;
      $('atViews').innerHTML = a.chips.map(([l, f]) => `<button type="button" class="at-vbtn ${{cur >= 0 && a.views[cur] === a.views[f] ? 'on' : ''}}" onclick="atView(${{f}})">${{l}}</button>`).join('')
        + (a.pitch || []).map(([l, f]) => `<button type="button" class="at-vbtn ${{s.pitch === f ? 'on' : ''}}" onclick="atPitch(${{f}})">${{l}}</button>`).join('');
    }}
    function atAuto() {{ const s = stOf(ANIMALS[AT.cur]); AT.auto = !AT.auto; s.pitch = null; s.target = null; renderTools(); }}
    function atView(f) {{
      const a = ANIMALS[AT.cur], s = stOf(a), step = stepOf(a);
      let t = f * step; while (t - s.th > 180) t -= 360; while (s.th - t > 180) t += 360;
      s.target = t; s.pitch = null; s.vel = 0; AT.auto = false; renderTools(); renderViews();
    }}
    function atPitch(f) {{
      const s = stOf(ANIMALS[AT.cur]); s.pitch = s.pitch === f ? null : f; AT.auto = false; renderTools(); renderViews();
      const im = pods()[AT.cur].querySelectorAll('img')[f]; im.classList.remove('pitch-in'); void im.offsetWidth; if (s.pitch === f) im.classList.add('pitch-in');
      s.moved += 90; beep('tick');
    }}
    function atProgress() {{
      const seen = Object.keys(AT.seen).length, turned = Object.keys(AT.turned).length;
      $('atProgress').innerHTML = `Explored <b>${{seen}}</b> / ${{N}} • turned <b>${{turned}}</b> / ${{N}}`;
      ANIMALS.forEach((a, i) => {{ const o = $('atOk' + i); if (o) o.textContent = AT.turned[a.key] ? '✓' : ''; }});
    }}
    // ---- pointer: drag the front animal to turn it; drag elsewhere, or click a side animal, to change animal
    function atDown(e) {{
      if (e.button !== undefined && e.button !== 0) return;
      const pod = e.target.closest('.at-pod'), i = pod ? +pod.dataset.i : -1;
      const front = i === AT.cur && e.target.closest('.at-view');
      const s = stOf(ANIMALS[AT.cur]);
      AT.drag = {{ mode: front ? 'turn' : 'swipe', pod: i, x: e.clientX, y: e.clientY, th0: s.th, lx: e.clientX, lt: performance.now(), moved: 0, pitched: false }};
      if (front) {{ AT.auto = false; s.target = null; s.vel = 0; pod.classList.add('drag'); renderTools(); }}
      $('atStage').setPointerCapture && $('atStage').setPointerCapture(e.pointerId);
    }}
    function atMove(e) {{
      const g = AT.drag; if (!g) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y; g.moved = Math.max(g.moved, Math.hypot(dx, dy));
      if (g.mode !== 'turn') return;
      const a = ANIMALS[AT.cur], s = stOf(a), now = performance.now();
      if (a.pitch && !g.pitched && Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx) * 1.4) {{ g.pitched = true; atPitch(a.pitch[dy > 0 ? 0 : 1][1]); return; }}
      if (a.yaw > 1) {{
        if (s.pitch !== null && Math.abs(dx) > 12) {{ s.pitch = null; renderViews(); }}
        const k = 360 / Math.max(260, AT.pw * 1.1);                 // a drag across the animal turns it most of the way round
        const nt = g.th0 - dx * k; s.moved += Math.abs(nt - s.th); s.th = nt;
        const dt = Math.max(1, now - g.lt); s.vel = -(e.clientX - g.lx) * k / dt * 1000; g.lx = e.clientX; g.lt = now;
      }} else {{ s.tilt = Math.max(-32, Math.min(32, dx * 0.22)); s.moved = Math.max(s.moved, Math.abs(s.tilt) * 2); }}
    }}
    function atUp(e) {{
      const g = AT.drag; if (!g) return; AT.drag = null;
      pods().forEach(p => p.classList.remove('drag'));
      if (g.mode === 'swipe') {{
        const dx = e.clientX - g.x;
        if (Math.abs(dx) > 50) atGo(dx < 0 ? 1 : -1);
        else if (g.moved < 8 && g.pod >= 0 && g.pod !== AT.cur) atSelect(g.pod);
      }} else if (Math.abs(stOf(ANIMALS[AT.cur]).vel) < 40) stOf(ANIMALS[AT.cur]).vel = 0;
    }}
    // ---- micro-animations: each species' resting rhythm (breathing, sniffing, throat pumping, hovering), applied to every pod
    const CALM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const BUBBLES = [[18, 6, 5.5, 0], [30, 4, 6.5, 2.1], [64, 7, 5, 1.2], [76, 5, 7, 3.4], [52, 3, 6, 4.6], [40, 5, 7.5, 5.8]]
      .map(([x, sz, d, w]) => `<span class="at-bub" style="left:${{x}}%;--s:${{sz}}px;--d:${{d}}s;--w:${{w}}s"></span>`).join('');
    const sinT = (t, period, ph = 0) => Math.sin(2 * Math.PI * (t / period + ph));
    function burst(t, every, len, ph) {{    // 0..1 envelope of a short burst that comes back every few seconds
      const x = ((t + ph * every) % every) / len; return x < 1 ? Math.sin(Math.PI * x) : 0;
    }}
    function lifeOf(key, t, ph) {{
      let sx = 1, sy = 1, tx = 0, ty = 0, rot = 0, sk = 0;
      const breathe = (period, amp) => {{ const b = sinT(t, period, ph); sy += amp * b; sx += amp * .55 * b; }};
      if (key === 'mouse' || key === 'rat') {{
        breathe(key === 'mouse' ? .42 : .55, .011);
        const e = burst(t, key === 'mouse' ? 3.6 : 4.4, .7, ph); ty -= 1.6 * e * Math.abs(sinT(t, .11)); sy += .006 * e * sinT(t, .11);   // a sniff: quick head bobs
        rot += .7 * sinT(t, 7.5, ph);
      }} else if (key === 'guineapig') {{
        breathe(.8, .014); rot += .5 * sinT(t, 9, ph);
        const e = burst(t, 6.5, .9, ph); ty -= 1.2 * e * Math.abs(sinT(t, .15));
      }} else if (key === 'rabbit') {{
        breathe(.7, .012);
        const e = burst(t, 2.9, .55, ph); ty -= 1 * e * Math.abs(sinT(t, .09)); sx += .003 * e;   // nose twitching
        rot += .4 * sinT(t, 8, ph);
      }} else if (key === 'frog') {{
        breathe(3.4, .01);
        sy += .005 * Math.max(0, sinT(t, .34, ph)); sx += .004 * Math.max(0, sinT(t, .34, ph));   // throat pumping air
        const c = burst(t, 9, .6, ph); sy -= .03 * c; sx += .015 * c;                               // settling, as if ready to hop
      }} else if (key === 'zebrafish') {{
        ty += -7 * sinT(t, 2.6, ph) - 3; rot += 1.3 * sinT(t, 3.4, ph + .25); sk += 1.4 * sinT(t, .95, ph); tx += 4 * sinT(t, 5.2, ph);
      }}
      return {{ tf: `translate(${{tx.toFixed(2)}}px, ${{ty.toFixed(2)}}px) rotate(${{rot.toFixed(3)}}deg) skewY(${{sk.toFixed(3)}}deg) scale(${{sx.toFixed(4)}}, ${{sy.toFixed(4)}})`, lift: ty }};
    }}
    function atLife(ts) {{
      if (CALM) return;
      const t = ts / 1000;
      pods().forEach((p, i) => {{
        const a = ANIMALS[i], L = lifeOf(a.key, t, i * .37), life = p.querySelector('.at-life');
        const has3d = p.classList.contains('has3d');    // a 3D model plays its own idle animation; the fish still hovers in the water
        if (life) life.style.transform = has3d ? '' : L.tf;
        if (has3d && a.key === 'zebrafish') p.querySelector('.at-3d').style.transform = L.tf.replace(/skewY\\([^)]*\\) scale\\([^)]*\\)/, '');
        if (a.key === 'zebrafish') {{ const sh = p.querySelector('.at-shadow'); if (sh) sh.style.opacity = (.75 + L.lift / 40).toFixed(3); }}
      }});
    }}
    // ---- animation loop: turntable cross-fades between neighbouring views, with a slight squash as it turns
    let atLast = null;
    function atFrame(ts) {{
      const dt = atLast === null ? 0 : Math.min(.05, (ts - atLast) / 1000); atLast = ts;
      const a = ANIMALS[AT.cur], s = stOf(a), p = pods()[AT.cur];
      if (p && !$('viewExperiment').classList.contains('hidden')) {{
        const imgs = p.querySelectorAll('img'), turn = p.querySelector('.at-turn'), shadow = p.querySelector('.at-shadow');
        if (a.yaw > 1) {{
          const step = stepOf(a), before = s.th, dragging = AT.drag && AT.drag.mode === 'turn';
          if (!dragging) {{
            if (AT.auto) s.th += 34 * dt;
            else if (Math.abs(s.vel) > 20) {{ s.th += s.vel * dt; s.vel *= Math.pow(.035, dt); }}
            else {{ s.vel = 0; const t = s.target !== null ? s.target : Math.round(s.th / step) * step; s.th += (t - s.th) * Math.min(1, dt * 7); if (Math.abs(t - s.th) < .05) {{ s.th = t; s.target = null; }} }}
          }}
          s.moved += Math.abs(s.th - before);
          const pos = ring(s.th / step, a.yaw), i = Math.floor(pos) % a.yaw, j = (i + 1) % a.yaw, t = pos - Math.floor(pos), u = Math.max(0, Math.min(1, (t - .35) / .3)), e2 = u * u * (3 - 2 * u);   // hold each view, then switch quickly
          imgs.forEach((im, f) => {{ im.style.opacity = s.pitch !== null ? (f === s.pitch ? 1 : 0) : f === i ? 1 - e2 : f === j ? e2 : 0; }});
          const w = s.pitch !== null ? a.w[s.pitch] : a.w[i] * (1 - e2) + a.w[j] * e2;
          turn.style.transform = s.pitch !== null ? '' : `scaleX(${{(1 - .16 * Math.sin(Math.PI * u)).toFixed(4)}})`;
          shadow.style.width = (24 + 60 * Math.min(1, w)) + '%';
          const m = AT.m3d[a.key];
          if (m) {{    // top and underside are seen from the 90° side view (head right), as in the photographs, however many views were photographed
            m.setYaw(m3dYaw(a, s.pitch !== null ? 90 : s.th)); m.setPitch(s.pitch === 4 ? Math.PI / 2 : s.pitch === 5 ? -Math.PI / 2 : 0);
            turn.style.transform = '';
          }}
          const ang = Math.round(ring(s.th, 360)) % 360;
          $('atAngle').textContent = s.pitch !== null ? (s.pitch === 4 ? 'Top' : 'Below') : ang + '°';
          $('atViewName').textContent = s.pitch !== null ? (s.pitch === 4 ? 'dorsal view' : 'ventral view') : a.views[Math.round(pos) % a.yaw].toLowerCase();
          $('atNeedle').setAttribute('transform', `rotate(${{ang}} 20 20)`);
          const vi = Math.round(pos) % a.yaw; if (vi !== AT.lastView) {{ AT.lastView = vi; renderViews(); }}
          if (!AT.turned[a.key] && s.moved >= 300) {{ AT.turned[a.key] = true; atProgress(); beep('ok'); }}
        }} else {{
          if (!AT.drag) s.tilt += (0 - s.tilt) * Math.min(1, dt * 6);
          turn.style.transform = `perspective(900px) rotateY(${{s.tilt.toFixed(2)}}deg)`;
          shadow.style.width = (24 + 60 * a.w[0]) + '%';
          $('atAngle').textContent = (s.tilt >= 0 ? '+' : '') + Math.round(s.tilt) + '°'; $('atViewName').textContent = 'tilt • ' + a.views[0].toLowerCase();
          $('atNeedle').setAttribute('transform', `rotate(${{s.tilt.toFixed(1)}} 20 20)`);
          if (!AT.turned[a.key] && s.moved >= 50) {{ AT.turned[a.key] = true; atProgress(); beep('ok'); }}
        }}
      }}
      atLife(ts);
      requestAnimationFrame(atFrame);
    }}
    // ---- the info card under the carousel
    function renderCard(a) {{
      const c = $('atCard'), i = ANIMALS.indexOf(a);
      c.style.setProperty('--acc', a.accent);
      c.innerHTML = `<div class="ac-in"><div class="ac-head"><div>
          <div class="ac-kick">Laboratory animal ${{i + 1}} of ${{N}}</div>
          <h2>${{a.name}}<i>${{a.sci}}</i></h2><p class="ac-tag">${{a.tag}}</p>
          <div class="ac-str">${{a.strains.map(s => `<span>${{s}}</span>`).join('')}}</div></div>
          <div class="ac-badge"><b>${{a.xp.length}}</b><span>XPRISM ${{a.xp.length === 1 ? 'module uses' : 'modules use'}} it</span></div></div>
        <div class="ac-stats">${{a.stats.map(([k, v, s]) => `<div class="ac-stat"><div class="k">${{k}}</div><div class="v">${{v}}</div><div class="s">${{s || '&nbsp;'}}</div></div>`).join('')}}</div>
        <div class="ac-grid">
          <section><h3>Characteristics</h3><ul>${{a.features.map(f => `<li>${{f}}</li>`).join('')}}</ul></section>
          <section><h3>Used in</h3><ul>${{a.uses.map(f => `<li>${{f}}</li>`).join('')}}</ul>
            <div class="ac-xp">${{a.xp.length ? a.xp.map(s => `<a href="${{s}}.html" target="_blank" rel="noopener" title="Open this module in a new tab">${{XP[s]}} ↗</a>`).join('') : '<span class="none">No XPRISM bench uses this species yet.</span>'}}</div></section>
          <section><h3>Handling and dosing</h3><div class="ac-dl">${{a.handling.map(([k, v]) => `<div><b>${{k}}</b>${{v}}</div>`).join('')}}</div></section>
        </div>
        <div class="ac-note"><b>Remember:</b> ${{a.note}}</div></div>`;
      c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap');
    }}
    // ---- observation sheet and results
    function renderObservation() {{
      renderWorksheetObs();
      $('atlasBox').innerHTML = tableHTML(['Animal', 'Species', 'Explored', 'Turned'], ANIMALS.map(a => [a.name, `<i>${{a.sci}}</i>`, AT.seen[a.key] ? '✓' : '—', AT.turned[a.key] ? '✓' : '—']));
      const pick = (a, k) => (a.stats.find(s => s[0] === k) || [])[1] || '—';
      $('cmpBox').innerHTML = tableHTML(['Animal', 'Body weight', 'Lifespan', 'Gestation', 'Body temperature', 'Heart rate', 'Main uses'],
        ANIMALS.map(a => [a.name, pick(a, 'Body weight') !== '—' ? pick(a, 'Body weight') : pick(a, 'Adult length'), pick(a, 'Lifespan'), pick(a, 'Gestation'), pick(a, 'Body temperature') !== '—' ? pick(a, 'Body temperature') : 'water ' + pick(a, 'Water temperature'), pick(a, 'Heart rate'), a.short]));
      const seen = Object.keys(AT.seen).length;
      if (seen < N) $('lblInferenceDetail').innerHTML += ` <b>Atlas:</b> ${{N - seen}} animal${{N - seen === 1 ? '' : 's'}} still to open.`;
    }}
    function buildResults() {{
      const r = buildWorksheetResults();
      r.rows.unshift(['Animals explored', `${{Object.keys(AT.seen).length}} / ${{N}}`], ['Animals turned', `${{Object.keys(AT.turned).length}} / ${{N}}`]);
      return r;
    }}
    function init() {{
      renderBench(); renderObservation(); showFeedback(CONFIG.start);
      const st = $('atStage');
      st.addEventListener('pointerdown', atDown); st.addEventListener('pointermove', atMove); st.addEventListener('pointerup', atUp); st.addEventListener('pointercancel', atUp);
      window.addEventListener('resize', atLayout);
      document.addEventListener('keydown', e => {{
        if ($('viewExperiment').classList.contains('hidden') || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {{
          e.preventDefault();
          if (e.shiftKey) {{ const a = ANIMALS[AT.cur]; if (a.yaw > 1) {{ const s = stOf(a); s.target = (s.target !== null ? s.target : Math.round(s.th / stepOf(a)) * stepOf(a)) + (e.key === 'ArrowRight' ? -1 : 1) * stepOf(a); s.pitch = null; AT.auto = false; renderTools(); }} }}
          else atGo(e.key === 'ArrowRight' ? 1 : -1);
        }}
      }});
      atBuild(); requestAnimationFrame(atFrame);
    }}
  </script>
  <script src="../assets/js/viva.js"></script>
  <script src="../assets/js/bench-fit.js"></script>
</body>
</html>
'''
out = ROOT / 'experiments' / f'{SLUG}.html'
out.write_text(page, encoding='utf-8', newline='')
print(out, len(page))
