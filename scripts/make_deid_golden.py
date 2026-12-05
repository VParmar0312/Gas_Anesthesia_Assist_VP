#!/usr/bin/env python3
"""E-03: builds the de-identification golden set (expo/tests/fixtures/deid-golden.json).

200 synthetic snippets: 160 built from templates with invented identifiers, whose exact spans are recorded as they are
inserted, and 40 written negatives (clinical text with no identifier). Every name, number, date and address is
invented; nothing comes from a real patient. Deterministic (seeded), so re-running gives the same file.
Run from the repository root: python3 scripts/make_deid_golden.py
"""
import json
import random
import re

random.seed(20261205)

FIRST = ["Maria", "James", "Aisha", "Wei", "Olga", "Tomas", "Priya", "Kwame", "Elena", "Diego", "Hannah", "Omar",
         "Grace", "Ivan", "Leila", "Mateo", "Nora", "Samuel", "Yuki", "Zara"]
LAST = ["Alvarez", "Brennan", "Castellanos", "Dubois", "Eriksen", "Fitzgerald", "Gallagher", "Hoffmann", "Ibarra",
        "Jankowski", "Kowalczyk", "Lindqvist", "Moreau", "Novak", "Okonkwo", "Petrov", "Quintana", "Rasmussen",
        "Sandoval", "Takahashi"]
STAFF = ["Ada Okafor", "Ravi Menon", "Lena Fischer"]
PROC = ["lap chole", "TKA", "C-section", "CABG", "hip fracture repair", "craniotomy", "VATS lobectomy", "TURP",
        "thyroidectomy", "ankle ORIF"]
TECH = ["GETA", "spinal", "MAC", "CSE", "GA with LMA"]
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
          "November", "December"]
STREETS = ["Maple", "Oak Ridge", "Lincoln", "Harbor View", "Cedar"]
SUFFIX = ["St", "Ave", "Road", "Lane", "Blvd"]


def mrn():
    return str(random.randint(1000000, 9999999))


def dob_slash():
    return f"{random.randint(1, 12):02d}/{random.randint(1, 28):02d}/{random.randint(1930, 2010)}"


def date_text():
    return f"{random.choice(MONTHS)} {random.randint(1, 28)}, 2026"


def phone():
    return f"({random.randint(201, 989)}) {random.randint(200, 999)}-{random.randint(1000, 9999)}"


GENERATORS = {
    "FULL": ("NAME", lambda: f"{random.choice(FIRST)} {random.choice(LAST)}"),
    "LAST": ("NAME", lambda: random.choice(LAST)),
    "FIRST": ("NAME", lambda: random.choice(FIRST)),
    "MRN": ("ID", mrn),
    "ACCT": ("ID", lambda: f"{random.randint(10000000, 99999999)}"),
    "SERIAL": ("ID", lambda: f"SN{random.randint(100000, 999999)}X{random.randint(10, 99)}"),
    "DOB": ("DATE", dob_slash),
    "DATE": ("DATE", date_text),
    "ISO": ("DATE", lambda: f"2026-{random.randint(1, 12):02d}-{random.randint(1, 28):02d}"),
    "MD": ("DATE", lambda: f"{random.randint(1, 12)}/{random.randint(1, 28)}"),
    "AGE90": ("AGE>89", lambda: str(random.randint(90, 104))),
    "PHONE": ("CONTACT", phone),
    "EMAIL": ("CONTACT", lambda: f"{random.choice(FIRST).lower()}.{random.randint(10, 99)}@examplemail.com"),
    "URL": ("CONTACT", lambda: f"https://portal.example-health.org/msg/{random.randint(1000, 9999)}"),
    "IP": ("CONTACT", lambda: f"10.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 254)}"),
    "ADDR": ("PLACE", lambda: f"{random.randint(10, 9999)} {random.choice(STREETS)} {random.choice(SUFFIX)}"),
    "ZIP": ("PLACE", lambda: f"NY {random.randint(10000, 14999)}"),
}

# Templates: {KEY} inserts a labelled identifier; {age}, {proc}, {tech}, {staff} insert ordinary text.
# "cue" says whether every name in the template follows a title or cue word the rules know.
TEMPLATES = [
    ("Pt {FULL}, {age} yo, for {proc} under {tech}", True),
    ("Patient name: {FULL}. MRN {MRN}. DOB {DOB}.", True),
    ("Mrs. {LAST} in room 4, ASA 3, consented for {proc}", True),
    ("Handoff: Mr. {LAST}, POD 1 after {proc}, call his wife at {PHONE}", True),
    ("Ms {LAST} ({age}F) NPO since 2200, for {proc}", True),
    ("Name - {FULL}, allergic to penicillin, for {proc}", True),
    ("MRN: {MRN}, acct {ACCT}, scheduled {DATE}", True),
    ("DOB: {DOB}; seen in pre-op clinic {DATE}", True),
    ("Lives at {ADDR}, {ZIP}; daughter's phone {PHONE}", True),
    ("Email from the patient ({EMAIL}) about fasting before {proc}", True),
    ("{AGE90} year old for {proc} under {tech}", True),
    ("Message sent through {URL} about the {proc}", True),
    ("Infusion pump serial {SERIAL}; {tech} for {proc}", True),
    ("Label printed at workstation {IP} for the {proc}", True),
    ("Born on {DOB}, {AGE90} yo M for {proc}", True),
    ("Follow-up {ISO} with Dr. {staff} after {proc}", True),
    # Patterns the rules are expected to miss today (no cue word, or a date without a year).
    ("{FULL} {age} y/o for {proc} under {tech}", False),
    ("Room 3: {LAST}, {age}M, {proc}, {tech}", False),
    ("Case list: {LAST}, {FIRST} | {MRN} | {DOB} | {proc}", False),
    ("{FIRST} is a {age}-year-old with OSA for {proc}", False),
    ("Surgery moved to {MD} for the {proc}", False),
]

NEGATIVES = [
    "67M for lap chole, ASA 3, GETA, OSA on CPAP, BMI 38",
    "BP 132/84, HR 72, SpO2 97% on room air, T 36.8",
    "Rocuronium 0.6 mg/kg, sugammadex 2 mg/kg if TOF 2 or more",
    "5'10\" 82 kg, Mallampati 3, thyromental distance 5 cm",
    "Hgb 9.8, Plt 142, INR 1.4, Cr 1.2, K 4.1",
    "Spinal at L3-4 with 12 mg hyperbaric bupivacaine and 100 mcg morphine",
    "Thoracic epidural T6-7, test dose lidocaine 1.5% with epi 1:200,000",
    "EF 35%, moderate MR, RVSP 45 mmHg on TTE from last year",
    "ACDF C5-6 with neuromonitoring, keep MAP above 80",
    "G2P1 at 39 weeks for repeat cesarean under spinal",
    "POD 2 after TKA, adductor canal catheter running at 8 mL/h",
    "NPO since 0200, last clear fluids 0530, start time 0730 in OR 12",
    "Case 3 of 5 in room 4, turnover 30 min",
    "Dr. Okafor is the attending; plan GA with ETT 7.0",
    "Attending Dr Menon wants an arterial line before induction",
    "Dexmedetomidine 0.5 mcg/kg/h, ketamine 0.25 mg/kg bolus",
    "TEE: LVEF 55%, no wall motion abnormality, trace AI",
    "ASA 4E, rapid sequence with succinylcholine 1.5 mg/kg",
    "Pediatric: 18 kg, ETT 5.0 cuffed at 15 cm at the lip",
    "Interscalene block with 15 mL ropivacaine 0.5%",
    "PONV score 3 of 4: dexamethasone 4 mg and ondansetron 4 mg",
    "Two 18 G IVs, type and screen sent, 2 units crossmatched",
    "Hx: HTN, DM2 on metformin, CKD 3a, prior anesthesia uneventful in 2019",
    "Fentanyl 50 mcg q5 min PRN in PACU, max 200 mcg",
    "Labor epidural at 4 cm, bupivacaine 0.0625% with fentanyl 2 mcg/mL at 10 mL/h",
    "TAP blocks bilateral, 20 mL each of ropivacaine 0.25%",
    "Craniotomy: mannitol 0.5 g/kg, keep PaCO2 35, head up 30 degrees",
    "AAA 6.2 cm, EVAR planned, cell saver available",
    "Glucose 182, insulin infusion per protocol, recheck in 1 h",
    "Pyloromyotomy, 4.2 kg, 5 weeks old, RSI after NG suction",
    "Dr. Fischer to supervise; Lena Fischer prefers propofol TIVA",
    "Extubated in OR, Aldrete 9, to PACU on 2 L nasal cannula",
    "Weight 70 kg, height 175 cm, IBW 70.5 kg",
    "Hip fracture, 88 yo F, fascia iliaca block then spinal",
    "QTc 468 ms on ECG, avoid droperidol",
    "Train-of-four 4 of 4, ratio above 0.9 before extubation",
    "Plan B: video laryngoscope, bougie, LMA size 4",
    "MAP 65 target, norepinephrine 0.05 mcg/kg/min",
    "Ankle block with 25 mL total, popliteal catheter not needed",
    "Turn off volatile at skin closure, aim for wake-up in 10 minutes",
]
assert len(NEGATIVES) == 40


def fill(template):
    text = ""
    ids = []
    pos = 0
    for m in re.finditer(r"\{(\w+)\}", template):
        text += template[pos:m.start()]
        key = m.group(1)
        if key in GENERATORS:
            kind, gen = GENERATORS[key]
            value = gen()
            ids.append({"type": kind, "key": key, "text": value, "start": len(text), "end": len(text) + len(value)})
            text += value
        else:
            text += {"age": lambda: str(random.randint(18, 85)), "proc": lambda: random.choice(PROC),
                     "tech": lambda: random.choice(TECH),
                     "staff": lambda: random.choice(STAFF).split()[1]}[key]()
        pos = m.end()
    text += template[pos:]
    return text, ids


snippets = []
i = 0
while len(snippets) < 160:
    template, cue = TEMPLATES[i % len(TEMPLATES)]
    text, ids = fill(template)
    snippets.append({"text": text, "identifiers": ids, "expectedByRules": cue})
    i += 1
for text in NEGATIVES:
    snippets.append({"text": text, "identifiers": [], "expectedByRules": True})

about = ("E-03 (D-09, ADR-002 §4): 200 synthetic snippets for de-identification recall, built by "
         "scripts/make_deid_golden.py (seeded). 160 contain invented identifiers whose exact spans are recorded; 40 are "
         "clinical text with none, to count false positives. Staff names are the resident's keep list: " +
         ", ".join(STAFF) + ". expectedByRules=false marks patterns the rules are known not to cover yet (a name "
                            "with no title or cue word, a month/day date without a year); they are measured, not left out.")
json.dump({"about": about, "keepNames": STAFF, "snippets": snippets},
          open("expo/tests/fixtures/deid-golden.json", "w"), ensure_ascii=False, indent=1)
print(f"wrote {len(snippets)} snippets, {sum(len(s['identifiers']) for s in snippets)} identifiers")
