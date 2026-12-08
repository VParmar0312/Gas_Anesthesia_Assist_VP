import type { Entry } from "./catalog";
import { coverageFor, GAPS } from "./blockCoverage";
import {
  BlockDetail,
  blockDetails,
  LOCAL_ANESTHETIC_GUIDE,
  LOCAL_ANESTHETIC_GUIDE_SOURCES,
} from "./blockDetails";
/**
 * Phase H: regional anesthesia atlas, one record per block (H-07 onward). Each block becomes a Library topic with the
 * same sections, so every block reads the same way. Images come later under the licence policy (H-02, H-03, H-31);
 * text is summarized in original words from the cited chapter.
 */
export interface Block {
  id: string;
  title: string;
  aliases: string[];
  summary: string;
  indications: string;
  ultrasound: string;
  volume: string;
  anatomy: string;
  cautions: string;
  sources: string[];
  related: string[];
}

/** Linked from every block page (H-05, H-06). */
export const BLOCK_SAFETY_LINKS = ["block-plan", "local-max", "last"];

export const blocks: Block[] = [
  {
    id: "block-interscalene",
    title: "Interscalene block",
    aliases: ["interscalene", "ISB", "shoulder block", "brachial plexus roots"],
    summary:
      "Shoulder and proximal humerus; spares C8–T1 and blocks the phrenic nerve.",
    indications:
      "Shoulder and upper arm surgery. Roots C5–C7 are blocked most densely and the ulnar nerve (C8–T1) is usually spared, so it does not suit surgery at or below the elbow. For the whole shoulder or clavicle surgery, the supraclavicular nerves (C3–C4, cervical plexus) and intercostobrachial nerve (T2) may need separate blocks. Continuous catheters give strong analgesia after shoulder surgery.",
    ultrasound:
      "Supine, head turned 30° or less away; a pad under the head and shoulder can make room for the hands. High-frequency linear probe across the interscalene groove at about C6 (cricoid level), short axis. The plexus usually shows as three hypoechoic circles between the anterior and middle scalene (C5, C6, C7, or C5 and two C6 rootlets). In-plane, from posterolateral, advancing anteromedially through the middle scalene; aim between the two most superficial nerves (usually C5 and C6). Keep tip and shaft in view.",
    volume:
      "About 10 mL for postoperative analgesia; 20–30 mL for surgical anesthesia. More volume means more phrenic nerve block. Check the total against the local anesthetic maximum.",
    anatomy:
      "The brachial plexus forms from the ventral rami of C5–T1 and passes between the anterior and middle scalene at the level of the cricoid cartilage (C6). The external jugular vein often crosses the groove there; the carotid artery and internal jugular vein lie anterior to the anterior scalene.",
    cautions:
      "Ipsilateral phrenic nerve block is almost certain (less with low-volume ultrasound techniques): consider severe lung disease and contralateral phrenic palsy; bilateral interscalene blocks are contraindicated. Horner syndrome and hoarseness (recurrent laryngeal nerve) are common; with contralateral vocal cord palsy, respiratory distress can follow. Vertebral artery injection (as little as 1 mL can cause a seizure), neuraxial spread, cord injury and pneumothorax are reported, mainly without ultrasound. Usual contraindications: infection at the site, severe coagulopathy, local anesthetic allergy, refusal.",
    sources: ["mm7-ch46"],
    related: ["block-supraclavicular", "local-max", "block-plan", "last"],
  },
  {
    id: "block-supraclavicular",
    title: "Supraclavicular block",
    aliases: [
      "supraclavicular",
      "SCB",
      "spinal of the arm",
      "brachial plexus divisions",
    ],
    summary: "Dense anesthesia at or below the elbow; corner-pocket injection.",
    indications:
      "Surgery at or distal to the elbow, with rapid, dense onset. It does not reliably block the suprascapular nerve, so it is not ideal for shoulder surgery unless that nerve is blocked too. The ulnar nerve can be spared; trace the plexus up and down to find the lower trunk. Catheters here give poorer analgesia than infraclavicular catheters and move more.",
    ultrasound:
      "Supine, head turned about 30° away. Linear high-frequency probe in the supraclavicular fossa above the clavicle, tilted slightly toward the chest. Find the subclavian artery, the first rib (bright line deep to it) and the pleura (moves with breathing). The plexus is a cluster of hypoechoic discs superficial and posterolateral to the artery, usually the trunk divisions. In-plane from posterolateral, advancing medially toward the artery; aspirate and inject in increments, often in several places, watching spread around the plexus. The corner pocket between artery, plexus and first rib is the most important site.",
    volume:
      "Highly variable, about 20–30 mL. Keeping the injection to the corner pocket has been reported to reduce phrenic block while giving surgical anesthesia.",
    anatomy:
      "The trunks pass over the first rib beside the subclavian artery and divide into anterior and posterior divisions behind the clavicle; the plexus is compact here, which explains the fast, dense block.",
    cautions:
      "Nearly half of patients have ipsilateral phrenic palsy (less with smaller volumes); use the same patient selection as for interscalene. Horner syndrome and recurrent laryngeal palsy can occur. Pneumothorax and subclavian artery puncture remain possible, though less likely with ultrasound.",
    sources: ["mm7-ch46"],
    related: ["block-interscalene", "local-max", "block-plan", "last"],
  },
  {
    id: "block-infraclavicular",
    title: "Infraclavicular block",
    aliases: ["infraclavicular", "ICB", "brachial plexus cords"],
    summary:
      "At or below the elbow at the cords; the best site for an arm catheter.",
    indications:
      "Surgery at or distal to the elbow, blocking the plexus at the cords. The upper arm and shoulder are not fully covered, and the intercostobrachial nerve (T2) is spared, as with every brachial plexus approach. Catheters here give better analgesia than supraclavicular or axillary catheters.",
    ultrasound:
      "Supine; abducting the arm to 90° greatly improves the view (a splint may need removing, and a fractured limb may need analgesia to position). High-frequency linear probe for resolution, or small curvilinear for a better needle view at this steep angle, in the parasagittal plane about 2 cm medial and 2 cm caudal to the coracoid. Find the axillary artery and vein in cross-section; the lateral, posterior and medial cords sit cephalad, posterior and caudad to the artery. A long (10 cm) needle enters 1–3 cm cephalad to the probe; the target is between the artery and the posterior cord, which is also where a catheter goes.",
    volume:
      "A single 30 mL injection between the axillary artery and the posterior cord works as well as separate injections at each cord.",
    anatomy:
      "Beyond the first rib, below the clavicle and deep to pectoralis minor, the divisions regroup as lateral, medial and posterior cords, named for their position around the axillary artery.",
    cautions:
      "Vascular puncture and pneumothorax are possible but less common than with the supraclavicular approach. Consider another approach with an indwelling catheter in the same subclavian region or a transvenous pacemaker on that side.",
    sources: ["mm7-ch46"],
    related: ["block-supraclavicular", "block-axillary", "local-max", "last"],
  },
  {
    id: "block-axillary",
    title: "Axillary block",
    aliases: ["axillary", "AXB", "brachial plexus terminal nerves"],
    summary:
      "Forearm and hand; separate injections around each terminal nerve.",
    indications:
      "Surgery distal to the elbow. The axillary, musculocutaneous and medial brachial cutaneous nerves leave the plexus above the injection site and are usually spared; block the musculocutaneous nerve separately if surgery involves the lateral forearm. Few contraindications.",
    ultrasound:
      "Supine with the arm abducted 90° (or the hand behind the head), head turned away; mark the axillary pulse. High-frequency linear probe across the axillary artery and veins. The needle enters on the superior (lateral) side of the probe and is advanced inferiorly (medially). Target each nerve separately around the artery: median, ulnar and radial, and the musculocutaneous nerve between the heads of coracobrachialis or between coracobrachialis and biceps.",
    volume:
      "5–10 mL around each nerve, because fascia often separates the nerves at this level; with four nerves that can reach 20–40 mL, so check the total against the local anesthetic maximum.",
    anatomy:
      "At the lateral border of pectoralis minor the cords become terminal nerves arranged around the axillary artery; their positions vary. The musculocutaneous nerve ends as the lateral antebrachial cutaneous nerve.",
    cautions:
      "Consider infection at the site, neuropathy and bleeding risk. The axilla is very vascular, so local anesthetic can be absorbed through small veins injured by the needle. A poor site for a catheter: much weaker analgesia than infraclavicular, and possibly more infection and dislodgement.",
    sources: ["mm7-ch46"],
    related: ["block-infraclavicular", "local-max", "last"],
  },
  {
    id: "block-femoral",
    title: "Femoral nerve block",
    aliases: ["femoral", "FNB", "femoral nerve"],
    summary:
      "Analgesia for hip, thigh and knee; quadriceps weakness, no weight bearing.",
    indications:
      "Postoperative analgesia for hip, thigh and knee surgery, and for the medial leg and ankle through the saphenous nerve. Alone it seldom gives surgical anesthesia. Few complications and contraindications; consider infection at the site, a previous vascular graft and local lymphadenopathy.",
    ultrasound:
      "High-frequency linear probe at the inguinal crease: femoral artery and vein in cross-section under the fascia iliaca. The nerve lies lateral to the artery and deep to the fascia iliaca, spindle-shaped with a honeycomb texture; the bright area deep to the artery is an artifact, not the nerve. In-plane from the lateral edge of the probe, through sartorius and under the fascia iliaca to just lateral to the nerve; watch spread under the fascia and around the nerve. A catheter placed superficial to the nerve gives less motor block with the same analgesia.",
    volume:
      "The chapter gives no fixed volume for the single-injection femoral block; inject while watching spread under the fascia iliaca and around the nerve, and check the total against the local anesthetic maximum.",
    anatomy:
      "The femoral nerve supplies the main hip flexors and knee extensors and much of the sensation of the hip and thigh. Its most medial branch, the saphenous nerve, supplies the skin of the medial leg and the ankle joint.",
    cautions:
      "It is the only motor supply to the quadriceps: the knee buckles on weight bearing, so the patient and every caregiver must know not to bear weight until it wears off (fall risk). Complications are relatively uncommon.",
    sources: ["mm7-ch46"],
    related: [
      "block-fascia-iliaca",
      "block-adductor-canal",
      "local-max",
      "last",
    ],
  },
  {
    id: "block-fascia-iliaca",
    title: "Fascia iliaca block (infra- and suprainguinal)",
    aliases: [
      "fascia iliaca",
      "FICB",
      "SIFI",
      "suprainguinal fascia iliaca",
      "3-in-1",
    ],
    summary: "High-volume plane block for hip and thigh analgesia.",
    indications:
      'Analgesia of the hip, thigh and knee, like a femoral block, by filling the plane under the fascia iliaca so that local anesthetic reaches the lumbar plexus branches. The infrainguinal approach usually blocks the femoral and lateral femoral cutaneous nerves but rarely, if ever, the obturator nerve despite the old "3-in-1" name. The suprainguinal approach keeps spread in the pelvic bowl, where the femoral, lateral femoral cutaneous and obturator nerves lie closer together, and may reach the articular branches to the hip.',
    ultrasound:
      'Infrainguinal: find the femoral vessels and fascia iliaca as for a femoral block, trace the fascia laterally to sartorius, and enter lateral to the probe to pierce the fascia at about the lateral third of the inguinal ligament. Suprainguinal: linear probe parasagittal, slightly oblique, just medial to the anterior superior iliac spine and across the inguinal ligament; find the fascia iliaca on iliacus and the "bow tie" where internal oblique and sartorius meet; enter at or just below the ligament, pierce the fascia iliaca and watch spread between it and iliacus.',
    volume:
      "Large volumes: about 30–50 mL infrainguinal and 50–60 mL suprainguinal. At these volumes, choose a concentration that keeps the total under the local anesthetic maximum.",
    anatomy:
      "The femoral and lateral femoral cutaneous nerves run in the same plane between the fascia iliaca and the muscles beneath it; above the inguinal ligament the lumbar plexus branches lie closer together.",
    cautions:
      "A plane block: success depends on spread under the fascia, not on finding a nerve. The large volume makes the total dose the main limit; know the maximum and the signs of local anesthetic toxicity.",
    sources: ["mm7-ch46"],
    related: ["block-femoral", "local-max", "last"],
  },
  {
    id: "block-adductor-canal",
    title: "Adductor canal block",
    aliases: ["adductor canal", "ACB", "saphenous", "subsartorial"],
    summary:
      "Knee and medial leg analgesia with less quadriceps weakness than a femoral block.",
    indications:
      "Analgesia of the knee and medial leg, single injection or catheter. The quadriceps is weakened less than with a femoral block: after total knee arthroplasty, patients with adductor canal catheters walked further on day 1 than those with a femoral block or no block. With a sciatic block, a saphenous block completes anesthesia below the knee.",
    ultrasound:
      "Supine, knee slightly bent and leg turned out. Linear probe transverse on the medial thigh halfway between the anterior superior iliac spine and the top of the patella. The femoral artery and vein lie deep to sartorius with the saphenous nerve just anterior to the vessels. Needle 2–3 cm lateral to the probe, in-plane to the triangle deep to sartorius and anterior to the artery; aspirate before injecting. Distal (subsartorial) saphenous option: needle medial to lateral into the plane between sartorius and vastus medialis below the canal.",
    volume:
      "15–20 mL in the adductor canal. Saphenous alone: 5–10 mL in the sartorius–vastus medialis plane (subsartorial) or below the tibial tuberosity, or about 5 mL around the medial malleolus.",
    anatomy:
      "The canal is bounded by sartorius (medial), vastus medialis (anterior) and the adductors (posterior). It holds the saphenous nerve and may include the posterior division of the obturator nerve and the nerve to vastus medialis.",
    cautions:
      "The femoral vessels lie beside the target; aspirate and inject in increments. Some quadriceps weakness is still possible, so assess before walking.",
    sources: ["mm7-ch46"],
    related: ["block-femoral", "block-popliteal-sciatic", "local-max", "last"],
  },
  {
    id: "block-popliteal-sciatic",
    title: "Popliteal sciatic block",
    aliases: [
      "popliteal",
      "sciatic",
      "popliteal sciatic",
      "foot and ankle block",
    ],
    summary:
      "Foot and ankle surgery; add a saphenous block for the medial leg.",
    indications:
      "Foot and ankle surgery, sparing much of the hamstrings so the patient can lift the foot by bending the knee. No sciatic block covers the skin of the medial leg or the ankle joint capsule; add a saphenous (or femoral) block for complete anesthesia below the knee.",
    ultrasound:
      "Prone (lateral or supine with the leg raised is possible but harder). Linear probe transverse at the apex of the popliteal fossa: femur, biceps femoris, popliteal vessels and the sciatic nerve or its branches, usually superficial and lateral to the vessels at the medial edge of biceps femoris, 2–6 cm deep. In-plane from lateral, through biceps femoris. For surgical anesthesia surround the nerve on all sides with several redirections; for analgesia one injection deep or superficial to the nerve is enough.",
    volume:
      "The chapter gives no fixed volume: inject in increments until spread surrounds the nerve (surgery) or lies beside it (analgesia). Injection inside the paraneural sheath speeds onset and lowers the volume needed for a surgical block.",
    anatomy:
      "The sciatic nerve (L4–S3) leaves the pelvis through the greater sciatic foramen and divides into tibial and common peroneal nerves in or just above the popliteal fossa. The fossa is bounded by biceps femoris laterally and semitendinosus and semimembranosus medially; the artery lies beside semitendinosus, the vein lateral to it, and the nerves superficial and lateral to the vein.",
    cautions:
      "The main site-specific risk is puncture of the popliteal vessels. In a subparaneural injection, avoid injecting into the fascicles, which can cause permanent axonal injury; it adds little when surgical anesthesia is not needed or for catheters.",
    sources: ["mm7-ch46"],
    related: ["block-adductor-canal", "local-max", "last"],
  },
  {
    id: "block-paravertebral",
    title: "Paravertebral block",
    aliases: ["paravertebral", "PVB", "thoracic paravertebral"],
    summary:
      "Unilateral chest or abdominal wall; 1–2 dermatomes each way per level.",
    indications:
      "Surgical anesthesia or analgesia for the thoracic or abdominal wall: mastectomy, inguinal or abdominal hernia, and unilateral open procedures such as nephrectomy or cholecystectomy. Each injection covers about 1–2 dermatomes above and below, so several levels may be needed. Simple mastectomy T2–T6 (inject at T3 and T5; add T2 for axillary dissection to cover C7–T2); inguinal hernia T10–L2; ventral hernia bilateral at the incision level. Long-acting local anesthetic lasts nearly 24 h; catheters are possible, but spread to several levels from one catheter varies.",
    ultrasound:
      "Large curvilinear probe, parasagittal or transverse. Identify transverse process, rib head, costotransverse ligament and pleura. Approach caudad to cephalad (parasagittal) or lateral to medial (transverse) in-plane through the costotransverse ligament; the pleura should be pushed down as you inject. Count levels down from the first rib or up from the twelfth. Landmark method: seated and flexed, 2.5 cm lateral to the top of the spinous process (in the thorax the nerve lies lateral to the spinous process above), contact the transverse process, then walk 1 cm caudad; depth is estimated, so pneumothorax risk is higher.",
    volume:
      "5–10 mL per level with ultrasound (5 mL per level with the landmark method). Two levels for a mastectomy (T3 and T5) is 10–20 mL; every added level adds to the total.",
    anatomy:
      "The thoracic paravertebral space lies between the superior costotransverse ligament (posterior), the parietal pleura (anterolateral), the vertebra and intervertebral foramen (medial) and the rib heads above and below. The spinal nerve there divides into a large anterior ramus (anterolateral wall and limbs) and a smaller posterior ramus (back).",
    cautions:
      "Pneumothorax is the main thoracic complication; lumbar injections put retroperitoneal structures at risk. Multilevel thoracic blocks can cause hypotension and bradycardia from sympathectomy.",
    sources: ["mm7-ch46"],
    related: [
      "block-erector-spinae",
      "block-pecs-serratus",
      "local-max",
      "last",
    ],
  },
  {
    id: "block-erector-spinae",
    title: "Erector spinae plane block",
    aliases: ["erector spinae", "ESP", "ESPB", "rib fracture block"],
    summary:
      "Simple fascial plane alternative to paravertebral; rib fractures.",
    indications:
      "Chest and abdominal wall surgery and rib fractures, as a simpler alternative to paravertebral block. Randomized trials found it gives less analgesia than paravertebral, but its simplicity may make it the better choice for non-experts or where complications of a paravertebral block would be hard to manage. Its mechanism is not settled; spread to the paravertebral space is one explanation.",
    ultrasound:
      "Linear or large curvilinear probe parasagittal on the back: trapezius, rhomboid and erector spinae over the transverse processes. A long needle enters caudad or cephalad to the probe and is guided in-plane to touch the transverse process. Inject and watch spread deep to erector spinae over several levels above and below.",
    volume:
      "Large volume, 30–50 mL, to cover many dermatomes from one injection; with bilateral blocks, choose a concentration that keeps the total under the maximum.",
    anatomy:
      "The erector spinae (iliocostalis, longissimus, spinalis) lie under trapezius and rhomboid high in the thorax and under latissimus dorsi lower down. The target plane is between the muscle and the transverse process.",
    cautions:
      "Pneumothorax has been reported. The large volume makes the total local anesthetic dose the main limit, especially with bilateral blocks.",
    sources: ["mm7-ch46"],
    related: ["block-paravertebral", "local-max", "last"],
  },
  {
    id: "block-pecs-serratus",
    title: "Pecs I/II and serratus anterior plane blocks",
    aliases: [
      "Pecs",
      "PECS I",
      "PECS II",
      "pectoral nerve block",
      "serratus anterior",
      "SAP",
      "SAPB",
    ],
    summary: "Chest wall plane blocks for breast and thoracic surgery.",
    indications:
      "Less invasive alternatives to paravertebral block for chest wall surgery. Pecs I targets the medial and lateral pectoral nerves between pectoralis major and minor. Pecs II adds a second injection between pectoralis minor and serratus anterior for the intercostobrachial, third to sixth intercostal and long thoracic nerves. The serratus anterior plane block moves the target to between serratus anterior and latissimus dorsi, where the lateral cutaneous branches of the intercostal nerves emerge, for the hemithorax. How these blocks compare with each other and with paravertebral needs more study.",
    ultrasound:
      "Pecs: linear probe at the midclavicular line, oblique to parasagittal; find pectoralis major and minor and the axillary vessels, then trace toward the insertion to see serratus anterior over the third and fourth ribs. In-plane from lateral: first between pectoralis major and minor (Pecs I), then through pectoralis minor to the plane above serratus (Pecs II). Serratus anterior plane: count down to the fourth or fifth rib in sagittal view, slide to the midaxillary line (nearly coronal); needle from superomedial toward inferolateral into the plane between latissimus dorsi and serratus anterior.",
    volume:
      "Pecs I 10–15 mL; Pecs II another 10–15 mL deeper. Serratus anterior plane 20–30 mL to hydrodissect the plane.",
    anatomy:
      "Pectoralis major and minor overlie serratus anterior and the third and fourth ribs at the front of the chest; in the midaxillary line serratus lies directly on the ribs with latissimus dorsi over it.",
    cautions:
      "For the serratus plane the target is only 1–3 cm deep even in obese patients; going deeper risks the pleura. Watch the combined volume when both Pecs injections are given.",
    sources: ["mm7-ch46"],
    related: [
      "block-paravertebral",
      "block-erector-spinae",
      "local-max",
      "last",
    ],
  },
  {
    id: "block-tap",
    title: "Transversus abdominis plane (TAP) block",
    aliases: ["TAP", "transversus abdominis", "abdominal wall block"],
    summary: "Lower abdominal wall below the umbilicus; no visceral analgesia.",
    indications:
      "Surgical anesthesia for minor superficial lower abdominal wall procedures, or analgesia after procedures below the umbilicus. For inguinal hernia, IV or local supplementation may be needed during peritoneal traction. Blocks the subcostal (T12), ilioinguinal (L1) and iliohypogastric (L1) nerves on that side.",
    ultrasound:
      "Lateral decubitus if possible, otherwise supine. Linear probe (curvilinear for very obese patients) parallel to the inguinal ligament just above the anterior superior iliac spine: external oblique, internal oblique and transversus abdominis, each with bright fascial borders. In-plane from just lateral (posterior) to the probe to the plane between internal oblique and transversus abdominis; look for an elliptical separation of the two fascial layers.",
    volume:
      "About 30 mL per side, as with other fascial plane blocks; bilateral blocks double the total, so choose the concentration with the maximum in mind.",
    anatomy:
      "For part of their course the T12 and L1 nerves run in the plane between internal oblique and transversus abdominis, which is where the local anesthetic must go.",
    cautions:
      "The peritoneum can be breached, with or without bowel perforation; ultrasound guidance is strongly recommended to reduce this risk.",
    sources: ["mm7-ch46"],
    related: [
      "block-rectus-sheath",
      "block-quadratus-lumborum",
      "local-max",
      "last",
    ],
  },
  {
    id: "block-rectus-sheath",
    title: "Rectus sheath block",
    aliases: ["rectus sheath", "RSB", "umbilical hernia block"],
    summary: "Bilateral midline abdominal wall block from xiphoid to pubis.",
    indications:
      "Surgical anesthesia for superficial midline abdominal wall procedures such as umbilical hernia repair, with no visceral analgesia. Bilateral continuous rectus sheath catheters are a less invasive alternative to thoracic epidural analgesia after midline laparotomy.",
    ultrasound:
      "Supine; linear probe transverse in the midline to find the linea alba, then scan laterally to the spindle-shaped rectus abdominis with the sheath above and below it. Needle from the lateral side of the probe at a shallow angle (so a sudden movement does not drive it deep), through the muscle to its deep surface; inject to separate the posterior sheath from the transversalis fascia.",
    volume:
      "20 mL to hydrodissect the sheath; the block is done on both sides, so count the combined total.",
    anatomy:
      "The anterior cutaneous branches of intercostal nerves T7–T12 pierce rectus abdominis; local anesthetic deep to the muscle on both sides gives an elliptical midline block from the xiphoid to the pubic symphysis.",
    cautions:
      "No analgesia for the viscera. Keep a shallow needle angle; the target is just above the transversalis fascia and peritoneum.",
    sources: ["mm7-ch46"],
    related: ["block-tap", "local-max", "last"],
  },
  {
    id: "block-quadratus-lumborum",
    title: "Quadratus lumborum blocks",
    aliases: [
      "quadratus lumborum",
      "QL",
      "QL1",
      "QL2",
      "QL3",
      "transmuscular QL",
    ],
    summary:
      "Lateral, posterior and transmuscular approaches for the lower thorax and lumbar wall.",
    indications:
      "Analgesia of the lower thoracic and lumbar regions. Clinical trials have shown benefit after cesarean delivery and laparoscopic gynecologic surgery, but most evidence is case series or cadaver work and the three approaches have hardly been compared.",
    ultrasound:
      "Type 1 (lateral): supine or lateral, probe transverse in the midaxillary line; needle from anterolateral through the posterior aponeurosis of transversus abdominis to the lateral surface of quadratus lumborum. Type 2 (posterior): lateral decubitus, slide posteriorly to the border between quadratus lumborum and erector spinae; needle from the lateral side in-plane to that fascial layer. Transmuscular (anterior): lateral or prone, large curvilinear probe; needle from posteromedial through erector spinae and quadratus lumborum to the border between quadratus lumborum and psoas.",
    volume:
      "20–30 mL for each approach (lateral, posterior or transmuscular); bilateral blocks double this, so check the total against the maximum.",
    anatomy:
      "Quadratus lumborum lies behind the posterior aponeurosis of transversus abdominis, in front of the erector spinae, and beside psoas; each approach targets a different surface of the muscle.",
    cautions:
      "The approaches differ in mechanism and the evidence is still thin; the transmuscular needle passes through two muscles to reach the psoas border. Bilateral blocks at 20–30 mL each make the total dose the main limit.",
    sources: ["mm7-ch46"],
    related: ["block-tap", "local-max", "last"],
  },
  {
    id: "block-ankle",
    title: "Ankle block",
    aliases: [
      "ankle",
      "ankle block",
      "foot block",
      "deep peroneal",
      "sural",
      "posterior tibial",
    ],
    summary:
      "Five injections for foot surgery; no epinephrine, no tourniquet analgesia.",
    indications:
      "Foot surgery: fast, low-technology and low-risk. All five nerves are needed for the whole foot, but most operations need only some. Unlike a sciatic block it gives no analgesia for a below-knee tourniquet and allows no catheter. Five injections are uncomfortable, so give adequate sedation and analgesia first.",
    ultrasound:
      "Landmark technique with a short, small-gauge needle. Deep peroneal: in the groove between extensor hallucis longus and extensor digitorum longus, just lateral to the dorsalis pedis pulse, to bone, infiltrating as you withdraw. From the same site, a subcutaneous wheal toward the lateral malleolus (superficial peroneal) and toward the medial malleolus (saphenous). Posterior tibial: just behind the posterior tibial artery behind the medial malleolus, deep to the flexor retinaculum. Sural: subcutaneously behind the lateral malleolus.",
    volume:
      "5 mL for each of the five nerves (25 mL for a complete block). Avoid excessive volume and avoid epinephrine or other vasoconstrictors, which risk ischemia.",
    anatomy:
      "Five nerves supply the foot. Saphenous (femoral branch, anterior to the medial malleolus, anteromedial foot) is the only one not from the sciatic. Deep peroneal (first web space, toe extensors), superficial peroneal (dorsum of foot and toes), posterior tibial (heel, medial and part of lateral sole, toe tips; behind the posterior tibial artery) and sural (lateral foot; between the Achilles tendon and lateral malleolus).",
    cautions:
      "Ischemic complications: keep volumes modest and use no vasoconstrictor. Patient discomfort from multiple injections is the main practical problem.",
    sources: ["mm7-ch46"],
    related: [
      "block-popliteal-sciatic",
      "block-adductor-canal",
      "local-max",
      "last",
    ],
  },
  {
    id: "block-cervical-plexus",
    title: "Cervical plexus block (superficial and deep)",
    aliases: [
      "cervical plexus",
      "superficial cervical plexus",
      "deep cervical plexus",
      "carotid endarterectomy block",
    ],
    summary:
      "Unilateral neck surgery; supplements interscalene for the clavicle and shoulder.",
    indications:
      "Unilateral neck surgery such as carotid endarterectomy, and with an interscalene block for clavicle or shoulder surgery. The superficial block targets the cutaneous branches (neck, anterior shoulder, clavicle); the deep block targets the C2–C4 roots. Randomized trials found no difference in surgical anesthesia between the two for carotid endarterectomy.",
    ultrasound:
      "Superficial: supine, head turned away; avoid the external jugular vein. Linear probe transverse on sternocleidomastoid halfway between mastoid and clavicle; the cutaneous nerves are round hypoechoic structures in the plane deep to the muscle; needle from the posterior side into that plane. Landmark version: at the same midpoint on the posterior border, inject subcutaneously toward the mastoid, then turn and inject caudad along the border. Deep: small curvilinear probe on the lateral neck; find C6 by its prominent anterior tubercle at the cricoid, scan up to C2; at C2, C3 and C4 place the needle beside each root just behind the probe; C1 is covered by spread from C2.",
    volume:
      "Superficial: 5–10 mL with ultrasound, or 5–10 mL in each direction with landmarks, using a dilute solution (for example bupivacaine 0.25%) because it is a field block. Deep: 5 mL at each of C2, C3 and C4 after careful aspiration.",
    anatomy:
      "The cervical plexus forms from the anterior rami of C1–C4 beside the transverse processes. Its four cutaneous branches (lesser occipital, greater auricular, transverse cervical, supraclavicular) all emerge at one point behind the midpoint of sternocleidomastoid; motor branches include the phrenic nerve and ansa cervicalis.",
    cautions:
      "Hemidiaphragmatic paresis can follow either technique, so take the same precautions as for interscalene. The deep block risks epidural or intrathecal spread through the foramen (reduced with in-plane needle guidance) and vertebral artery injection, where a very small dose can cause a seizure.",
    sources: ["mm7-ch46"],
    related: ["block-interscalene", "local-max", "last"],
  },
  {
    id: "block-peng",
    title: "Pericapsular nerve group (PENG) block",
    aliases: [
      "PENG",
      "pericapsular",
      "hip fracture block",
      "anterior hip capsule",
    ],
    summary:
      "Anterior hip capsule analgesia; better first-hour relief than infrainguinal fascia iliaca.",
    indications:
      "Analgesia for hip fracture and hip surgery by targeting the sensory branches of the femoral, obturator and accessory obturator nerves to the anterior hip capsule. In an emergency department RCT (64 patients), PENG gave more pain relief in the first hour than infrainguinal fascia iliaca (summed pain intensity difference 62.7% vs 38.0%), with no difference in rescue opioid or adverse events. Against the suprainguinal fascia iliaca approach, neither has been shown clearly better; perioperative studies report less motor block with PENG.",
    ultrasound:
      "Curvilinear probe (2–6 MHz in the trial) at the level of the inguinal ligament. In-plane, advance the needle (18 G, 90 mm in the trial) until the tip touches the iliopubic eminence beneath the psoas tendon. Inject up to 2 mL saline to confirm the plane, then inject incrementally; anterior displacement of the psoas tendon confirms the right plane.",
    volume:
      "20 mL in the trial (levobupivacaine 0.375% with dexamethasone 4 mg); at 20 mL or more, spread can reach the intertrochanteric region near the fracture. Check the total against the maximum, especially if combined with another block.",
    anatomy:
      "The anterior hip capsule is supplied by articular branches of the femoral, obturator and accessory obturator nerves, which lie in the plane between the psoas tendon and the iliopubic eminence; the infrainguinal fascia iliaca block usually misses the obturator branches.",
    cautions:
      "Deeper than a fascia iliaca block, so it may carry more risk in patients taking anticoagulant or antiplatelet drugs. The block does not reliably change skin sensation, so success cannot be checked by a sensory test. Evidence is still limited: trials are small and a meta-analysis noted high risk of bias.",
    sources: ["dipietro-2025-peng"],
    related: ["block-fascia-iliaca", "block-femoral"],
  },
  {
    id: "block-ipack",
    title: "iPACK block",
    aliases: [
      "iPACK",
      "IPACK",
      "posterior knee capsule",
      "popliteal artery and capsule of the knee",
    ],
    summary:
      "Posterior knee analgesia after knee arthroplasty; evidence of added benefit is mixed.",
    indications:
      "Posterior knee pain after total knee arthroplasty, usually added to an adductor canal block, aiming to spare motor function below the knee. A systematic review of 8 RCTs (777 patients) found similar opioid use with or without iPACK (moderate-quality evidence) and no difference in walking distance or complications. Movement pain in recovery was lower in some trials but pain at 24 h was similar or higher (low quality); the review does not support routine use.",
    ultrasound:
      "Ultrasound-guided infiltration in the interspace between the popliteal artery and the posterior capsule of the knee. Proximal site: the distal femoral shaft about one to two fingerbreadths above the base of the patella. Distal site: the upper femoral condyle. In cadavers the proximal site spread more anteromedially (superior medial genicular nerve) and the distal site more anterolaterally (superior lateral genicular nerve and the anterior branch of the common fibular nerve).",
    volume:
      "20–25 mL in the trials (20 mL in most), often levobupivacaine 0.25% with epinephrine. It is usually given with an adductor canal block, so add both to the total; two trials in the review exceeded common maximum doses.",
    anatomy:
      "The target holds the articular branches to the back of the knee, including the medial and lateral genicular nerves, between the popliteal artery and the joint capsule, away from the main sciatic trunk.",
    cautions:
      "The popliteal artery and its branches are next to the target, so intravascular injection and systemic toxicity are possible; aspirate and inject in increments. A continuous adductor canal catheter may already spread to the same posterior branches. Not easy to do after surgery under the dressings; a popliteal plexus block has been described as a rescue.",
    sources: ["dsouza-2021-ipack"],
    related: ["block-adductor-canal", "block-popliteal-sciatic"],
  },
  {
    id: "block-median",
    title: "Median nerve block (elbow and forearm)",
    aliases: [
      "median",
      "median nerve",
      "forearm block",
      "wrist block median",
      "hand block",
    ],
    summary:
      "Lateral palm and palmar thumb to half the ring finger; rescue for a patchy plexus block.",
    indications:
      "Minor procedures on the lateral palm or the palmar side of the thumb, index, middle and half of the ring finger. Also combined with the ulnar and radial blocks for more of the hand, or used as a rescue when a brachial plexus block misses this area.",
    ultrasound:
      "Arm by the side or slightly out, hand free. High-frequency linear probe across the mid-forearm, where the nerve sits between flexor digitorum superficialis and profundus; the tendons can look like the nerve, but scanning upward the tendons turn into muscle while the nerve stays the same. At the elbow it lies 1–2 cm deep, medial to the brachial artery. Short 22 G needle in-plane from the ulnar side of the probe, ulnar to radial, to ring the nerve without touching it.",
    volume:
      "4–8 mL around the nerve (Morgan & Mikhail); Barash aims for about 5 mL with circumferential spread after a small D5W test.",
    anatomy:
      "The median nerve comes from the lateral and medial cords, runs medial to the brachial artery, and at the elbow lies medial to the artery near the biceps tendon. It then follows the interosseous membrane to the carpal tunnel, deep to palmaris longus at the wrist crease. It supplies most forearm flexors and the thenar muscles and the sensation of the lateral palm and palmar lateral three and a half fingers.",
    cautions:
      "Persistent numbness or tingling is more common after distal upper limb and brachial plexus blocks than after lower limb blocks; it usually settles with reassurance and follow-up. Inject slowly with low pressure, never after a paresthesia; blood in the tubing means a vessel. Usual contraindications: infection at the site, refusal, local anesthetic allergy.",
    sources: ["mm7-ch46", "barash9-ch36"],
    related: ["block-ulnar", "block-radial", "block-axillary"],
  },
  {
    id: "block-ulnar",
    title: "Ulnar nerve block (forearm)",
    aliases: ["ulnar", "ulnar nerve", "forearm block", "hand block ulnar"],
    summary:
      "Medial hand and little finger; block above where the nerve meets the ulnar artery.",
    indications:
      "Procedures on the medial hand, little finger and half of the ring finger, combined with the median and radial blocks, or as a rescue for an incomplete plexus block.",
    ultrasound:
      "High-frequency linear probe across the anterior forearm at the junction of its middle and distal thirds, where the nerve runs beside the ulnar artery, over the ulna and flexor carpi ulnaris. Find nerve and artery together, then slide upward until they separate, so the injection is away from the artery. Short 22 G needle in-plane, ulnar to radial (medial to lateral), to surround the nerve.",
    volume:
      "4–8 mL around the nerve (Morgan & Mikhail); Barash aims for about 5 mL, and only 1–4 mL if the nerve is blocked near the elbow.",
    anatomy:
      "The ulnar nerve continues the medial cord, stays medial to the axillary and brachial arteries, and passes behind the medial epicondyle (where it is palpable and where cubital tunnel compression occurs). In the forearm it lies among the deep flexors and joins the ulnar artery on its medial side; at the wrist it is lateral to the flexor carpi ulnaris tendon and medial to the artery. It supplies the intrinsic hand muscles other than the thenar group.",
    cautions:
      "Do not inject into the groove behind the medial epicondyle under pressure or after a paresthesia (nerve injury). Blood in the tubing during a forearm block means the ulnar artery. Persistent sensory symptoms are more common after distal upper limb blocks; most resolve.",
    sources: ["mm7-ch46", "barash9-ch36"],
    related: ["block-median", "block-radial", "block-axillary"],
  },
  {
    id: "block-radial",
    title: "Radial nerve block (above the elbow and forearm)",
    aliases: [
      "radial",
      "radial nerve",
      "snake eyes",
      "forearm block",
      "hand block radial",
    ],
    summary:
      "Dorsal radial hand and thumb; block a few centimetres above the elbow before the nerve divides.",
    indications:
      "Procedures on the dorsal radial side of the wrist and hand and the dorsal thumb to half the ring finger; combined with the median and ulnar blocks, or as a rescue for an incomplete plexus block.",
    ultrasound:
      'Supine, arm slightly out, rotated and extended at the elbow. High-frequency linear probe on the anterolateral arm just above the elbow: the nerve lies between brachialis and brachioradialis over the humerus. Block it about 2 cm or more above the elbow, before it divides into deep and superficial branches, or 2–3 cm below the lateral epicondyle, where the two branches look like "snake eyes" deep to brachioradialis. Short 22 G needle in-plane or out-of-plane from the anterior side of the probe, through the brachioradialis fascia, approaching the nerve from the side; touching the humerus means the needle is too deep.',
    volume:
      "4–8 mL around the nerve (Morgan & Mikhail); Barash aims for about 5 mL with circumferential spread after a small D5W test. A subcutaneous field block at the base of the thumb and index finger reaches the superficial branch.",
    anatomy:
      "The radial nerve continues the posterior cord, winds behind the humerus in the spiral groove (where shaft fractures can trap or cut it), then passes in front of the lateral epicondyle deep to brachioradialis and divides. The deep branch supplies the forearm extensors; the superficial branch follows the radial artery and crosses the anatomical snuffbox to the dorsal radial wrist and fingers.",
    cautions:
      "Humeral fractures near the spiral groove, or their fixation, can trap or cut the nerve, which matters when judging any deficit after the block. Inject slowly with low pressure, never after a paresthesia. Persistent sensory symptoms are more common after distal upper limb blocks; most resolve.",
    sources: ["mm7-ch46", "barash9-ch36"],
    related: ["block-median", "block-ulnar", "block-axillary"],
  },
  {
    id: "block-sciatic-subgluteal",
    title: "Subgluteal (transgluteal) sciatic nerve block",
    aliases: [
      "subgluteal sciatic",
      "transgluteal sciatic",
      "proximal sciatic",
      "sciatic nerve",
      "gluteal sciatic",
    ],
    summary:
      "Posterior thigh and knee to the foot; pairs with a femoral or lumbar plexus block for knee surgery.",
    indications:
      "Surgery or analgesia needing the posterior knee and, variably, the posterior thigh (posterior femoral cutaneous nerve). Combined with a femoral or lumbar plexus block for knee surgery such as tibial plateau fixation, knee arthroplasty or below-knee amputation. If the patient needs to walk with crutches while the block lasts, a popliteal block spares more hamstring strength.",
    ultrasound:
      "Sims position (lateral, operative side up, upper leg flexed) or prone. Large curvilinear probe (linear in very thin patients) placed across the buttock midway between the ischial tuberosity and the greater trochanter, with both bones in view. The gluteal muscles lie superficial with a bright fascial layer at their deep border; the triangular sciatic nerve sits just under it, on quadratus femoris. Needle in-plane from just lateral to the probe near the trochanter, to the nerve's side under gluteus maximus; watch the spread around the nerve. Nerve stimulation helps in obese patients and after amputation.",
    volume:
      "Barash gives 20–30 mL next to the nerve (Morgan & Mikhail gives no volume for this approach); use a lower concentration if other leg blocks are added, and check the total against the local anesthetic maximum.",
    anatomy:
      "The sciatic nerve (L4–S3) leaves the pelvis through the greater sciatic foramen and runs down the back of the thigh, dividing into tibial and common peroneal nerves near the popliteal fossa. It supplies the hamstrings, all muscles below the knee, and sensation of the posterior knee and the whole leg, ankle and foot except the medial leg and ankle (saphenous). The posterior femoral cutaneous nerve is blocked more often the higher the approach.",
    cautions:
      "Blocks the hamstrings and every muscle below the knee, so the patient cannot use that leg while it lasts; choose a popliteal block when early walking with crutches is planned. The older, more proximal Labat approach is deep, poorly seen and closer to the pelvic viscera. Bleeding disorders and anticoagulation raise the risk of hematoma, as for any block. Usual contraindications: infection at the site, refusal, local anesthetic allergy.",
    sources: ["mm7-ch46", "barash9-ch36"],
    related: ["block-popliteal-sciatic", "block-femoral", "block-ankle"],
  },
  {
    id: "block-stellate",
    title: "Stellate ganglion (cervicothoracic sympathetic) block",
    aliases: [
      "stellate",
      "stellate ganglion",
      "SGB",
      "cervicothoracic sympathetic block",
      "cervical sympathetic block",
    ],
    summary:
      "Sympathetic block of the head, neck and arm at C6; Horner syndrome and a warm arm mean success.",
    indications:
      "Pain of the head, neck, arm and upper chest with a sympathetic component (complex regional pain syndrome, acute herpes zoster and postherpetic pain, vasospastic and peripheral vascular disease of the arm). Also post-traumatic stress disorder, severe menopausal vasomotor symptoms and refractory ventricular tachycardia. It blocks all cervical and the upper thoracic ganglia; larger volumes reach T5.",
    ultrasound:
      "Supine, neck extended and turned away. Linear probe across the neck at the cricoid, moved laterally until the C6 transverse process (Chassaignac tubercle), carotid artery, internal jugular vein and longus colli are in view. 4–5 cm, 22 G needle in-plane from lateral to medial, aiming just medial to the tubercle and in front of the prevertebral fascia. C6 is preferred because the vertebral artery can be hit at C7. Landmark (paratracheal) technique: head extended, push sternocleidomastoid and the carotid sheath aside, enter at the medial edge of the muscle at C6 (or C7, 3–5 cm above the clavicle), touch the transverse process, then withdraw 2–3 mm.",
    volume:
      "After negative aspiration, a 1 mL test dose to exclude vertebral or subclavian artery and dural sleeve injection, then 4–5 mL more with ultrasound (5–10 mL in total with the landmark technique).",
    anatomy:
      "The stellate ganglion is usually the fused lower cervical and first thoracic ganglion. It lies behind the origin of the vertebral artery from the subclavian artery, in front of longus colli and the first rib, anterolateral to the prevertebral fascia and medial to the scalenes. Some sympathetic fibres to the arm (Kuntz nerves, T2–T3) join the brachial plexus in the axilla and can be missed by a stellate block.",
    cautions:
      "Signs of success: a warmer ipsilateral arm and Horner syndrome (ptosis, miosis, enophthalmos, nasal congestion, no sweating of the face and neck). Complications: intravascular (vertebral or subclavian artery) or subarachnoid injection, hematoma, pneumothorax, epidural spread, brachial plexus block, hoarseness from recurrent laryngeal block, and rarely osteomyelitis or mediastinitis after esophageal puncture, more with a left-sided approach. The posterior approach has the most pneumothorax.",
    sources: ["mm7-ch47"],
    related: ["block-interscalene", "block-cervical-plexus", "last"],
  },
  {
    id: "block-genicular",
    title: "Genicular nerve block",
    aliases: ["genicular", "genicular nerves", "knee block", "GNB"],
    summary:
      "Motor-sparing knee analgesia: 5 mL at three periosteal sites beside the genicular arteries.",
    indications:
      "Knee pain without quadriceps weakness, for example after total knee arthroplasty or for knee osteoarthritis. In one trial after knee arthroplasty (88 patients), a postoperative genicular block used more morphine than surgeon periarticular infiltration, with equal quadriceps strength The authors note it stays out of the surgical field, unlike infiltration.",
    ultrasound:
      "Linear probe in the long axis of the bone: scan up and down the femur and tibia to where the shaft meets the condyle (metaphysis). Find the genicular artery there with color Doppler; the nerve runs with it on the periosteum. Three targets: superolateral and superomedial on the femur, inferomedial on the tibia. Needle in-plane to the periosteum beside the artery; aspirate before each injection.",
    volume:
      "5 mL at each of the three sites (15 mL in total; the trial used bupivacaine 0.25% with epinephrine 1:400,000). Add it to any other blocks when checking the maximum.",
    anatomy:
      "The superolateral, superomedial and inferomedial genicular nerves supply the anterior knee capsule and travel with the matching genicular arteries along the bone at the junction of shaft and condyle.",
    cautions:
      "The inferolateral site is avoided because the common peroneal nerve lies near it (foot drop). Arteries sit beside every target: aspirate and inject slowly. It does not block the skin incision or the posterior capsule.",
    sources: ["eid-2023-genicular"],
    related: ["block-adductor-canal", "block-ipack", "block-femoral"],
  },
  {
    id: "block-clavipectoral",
    title: "Clavipectoral fascial plane block",
    aliases: [
      "clavipectoral",
      "CPB",
      "clavicle block",
      "clavicle fracture block",
    ],
    summary:
      "Clavicle analgesia without phrenic or arm block: fluid on the clavicle under its fascia, both sides of the fracture.",
    indications:
      "Clavicle fracture fixation and other clavicle surgery, often combined with a superficial cervical plexus block for the skin over the clavicle. In a randomized trial of 50 clavicle fixations, superficial cervical plexus plus clavipectoral block gave longer analgesia than superficial cervical plexus plus interscalene, kept arm strength and caused no hemidiaphragmatic paresis, which makes it attractive with lung disease.",
    ultrasound:
      "High-frequency linear probe on the anterior surface of the clavicle, on each side of the fracture. Find the bright curved clavicle with its shadow and the clavipectoral fascia lying on the bone. Needle in-plane from caudal to cephalad onto the top of the clavicle, then inject to lift the fascia off the periosteum.",
    volume:
      "10–15 mL on each side of the injury (for example ropivacaine 0.5%); for a midshaft fracture, 10 mL medial and 10 mL lateral. Add a superficial cervical plexus block for the skin.",
    anatomy:
      "The suprascapular, subclavian, lateral pectoral and long thoracic nerves are thought to send terminal branches through the plane between the clavipectoral fascia and the clavicle; the skin over the clavicle comes from the supraclavicular nerves of the superficial cervical plexus. Clavicle innervation is still debated.",
    cautions:
      "The clavicle is a backstop, so the injection is superficial and away from the plexus, pleura and neck vessels; no complications in the published series, but numbers are small. It does not reliably numb the skin of the incision.",
    sources: ["kukreja-2020-clavipectoral", "xu-2023-clavipectoral"],
    related: [
      "block-cervical-plexus",
      "block-interscalene",
      "block-supraclavicular",
    ],
  },
  {
    id: "block-common-peroneal",
    title: "Common peroneal nerve block at the fibular head",
    aliases: [
      "common peroneal",
      "common fibular",
      "peroneal nerve block",
      "fibular head block",
    ],
    summary:
      "Uncommon rescue block of the lateral leg and dorsum of the foot where the nerve wraps the fibular head.",
    indications:
      "Supplies the lateral lower leg and, through the deep and superficial peroneal nerves, the dorsum of the foot and the first web space. Described mainly in case reports as a rescue. When a popliteal block has failed or the sciatic nerve cannot be found (for example in severe obesity), the tibial nerve can be blocked in the popliteal fossa and the common peroneal nerve here.",
    ultrasound:
      "Linear probe across the lateral knee, scanned down from the level of the patella toward the fibular head. The nerve sits just posterior and lateral to the fibular head and is superficial; the fibular head is the landmark. Needle in-plane to place local anesthetic around the nerve. There are no major vessels at this level, because the popliteal artery runs medially below the knee.",
    volume:
      "The case report limited the volume to 10 mL to avoid compressing the nerve against the fibula; there is no established dose.",
    anatomy:
      "The common peroneal (fibular) nerve leaves the sciatic nerve near the popliteal fossa, leaves the popliteal fossa between the head and neck of the fibula and divides into the deep peroneal nerve (anterior compartment, toe extensors, first web space) and the superficial peroneal nerve (lateral compartment, dorsum of the foot).",
    cautions:
      "The nerve is pressed against bone here and is prone to compression injury, so use low volume and low injection pressure. Toe extension (deep peroneal) is weak while it lasts. The evidence is limited to case reports.",
    sources: ["kilicaslan-2014-peroneal", "mm7-ch46"],
    related: ["block-popliteal-sciatic", "block-ankle", "block-genicular"],
  },
  {
    id: "block-ilioinguinal",
    title: "Ilioinguinal and iliohypogastric nerve block",
    aliases: [
      "ilioinguinal",
      "iliohypogastric",
      "II/IH block",
      "ilioinguinal block",
      "inguinal hernia block",
      "orchiopexy block",
    ],
    summary:
      "Inguinal area (hernia repair, orchiopexy): the L1 nerves just inside the anterior superior iliac spine.",
    indications:
      "Procedures in the inguinal area, including hernia repair and orchiopexy. A lumbar plexus block is a poor choice here because these nerves leave the plexus higher (L1–L2) than the roots it targets (L3–L5). A TAP block above the iliac crest also reaches them.",
    ultrasound:
      "Landmark (fascial click) technique: insert a 25 G, 36–50 mm blunted needle vertically about 1–2 cm medial and 1–2 cm inferior to the anterior superior iliac spine until a click is felt, presumably between internal oblique and transversus abdominis, and inject there; a further 0.5–1 mL under the skin catches the iliohypogastric nerve. Even experienced hands placed the needle deep to transversus abdominis more than 40% of the time when checked with ultrasound, which is the case for ultrasound guidance (see the ultrasound fields above).",
    volume:
      "Landmark technique: about 10–15 mL (0.3–0.5 mL/kg in children). With ultrasound, less is needed when the nerves are clearly seen: one or two injections depending on how many distinct nerves are found; 0.075 mL/kg was effective for a single injection in children.",
    anatomy:
      "L1 divides into an upper part (iliohypogastric and ilioinguinal nerves) and a lower part that joins L2 as the genitofemoral nerve. The iliohypogastric nerve pierces transversus abdominis above the iliac crest; its anterior branch pierces internal oblique about 2 cm medial to the anterior superior iliac spine, runs under external oblique above the inguinal canal and ends in suprapubic skin, while its lateral branch supplies anterolateral gluteal skin. The ilioinguinal nerve pierces internal oblique, enters the inguinal canal outside the spermatic cord and leaves through the superficial ring to supply the scrotum or labium majus and the adjacent thigh. At the level of the anterior superior iliac spine the two may still be a single trunk.",
    cautions:
      "Complications are mostly volume related: local anesthetic systemic toxicity and transient femoral nerve palsy. Blind needles often end up too deep (beyond transversus abdominis), so the peritoneum is at risk; an in-plane, medial-to-lateral approach lowers that risk. Skin supply from these nerves varies so much that clinical testing cannot show which nerve is blocked.",
    sources: ["barash9-ch36"],
    related: [
      "block-tap",
      "block-caudal",
      "setup-inguinal-hernia",
      "setup-pediatric-hernia",
      "setup-orchiopexy",
    ],
  },
  {
    id: "block-caudal",
    title: "Caudal block (single shot and threaded catheter)",
    aliases: [
      "caudal",
      "caudal epidural",
      "pediatric caudal",
      "caudal catheter",
      "sacral hiatus",
      "single-shot caudal",
    ],
    summary:
      "Sacral epidural through the sacral hiatus; mostly in children under general anesthesia, and in adults for anorectal surgery.",
    indications:
      "Children: usually placed after induction and combined with general anesthesia for intraoperative supplementation and postoperative analgesia in surgery below the diaphragm (urogenital, rectal, inguinal, lower extremity); increasingly used as the surgical anesthetic in infants. Adults: anorectal surgery, giving dense sacral block with little cephalad spread, placed in the same prone jackknife position used for surgery. Threaded catheters (Jaffe 12.4–12.5): in infants (Jaffe gives under 8–10 kg, under 1 year) a caudal catheter advanced to thoracic levels (T8–T10) serves thoracotomy and upper abdominal surgery, with the tip confirmed by ultrasound, Doppler or fluoroscopy. Single-shot caudal suits minor cases (Jaffe 12.6).",
    ultrasound:
      "Lateral or prone with one or both hips flexed. Feel the hiatus as a groove above the coccyx between the two sacral cornua; with the posterior superior iliac spines it forms an equilateral triangle. After sterile preparation, advance an 18–23 G needle or IV catheter at 45° cephalad until a pop marks the sacrococcygeal ligament, then flatten the angle and advance a little. Aspirate for blood and CSF; inject in increments with frequent aspiration (some also give a test dose). Ultrasound has also been used to guide the block.",
    volume:
      "Children: 0.5–1.0 mL/kg of bupivacaine or ropivacaine 0.125–0.25%, with or without epinephrine; morphine (for example 30–40 mcg/kg) or clonidine may be added, and analgesia can last hours after surgery. Adults (anorectal): 15–20 mL of lidocaine 1.5–2.0% with or without epinephrine, with fentanyl 50–100 mcg if wanted. Check the total against the maximum for the child's weight.",
    anatomy:
      "The caudal space is the sacral part of the epidural space. The sacral hiatus, left by the unfused S4 and S5 laminae, is covered by the sacrococcygeal ligament and is easy to feel in infants and children. The dural sac ends at S1 in adults but at about S3 in infants, so accidental intrathecal injection is a real concern in infants. A calcified ligament can make the block difficult or impossible in older adults.",
    cautions:
      "Uncommon but serious: total spinal, and intravascular injection causing seizures or cardiac arrest; tachycardia (with epinephrine) or growing T waves on the ECG suggest intravascular injection. Avoid in adults with a pilonidal cyst (the needle can carry bacteria into the epidural space). Check coagulation before a catheter (Jaffe 12.5); epidural and caudal catheters can cause urinary retention (Jaffe 12.6).",
    sources: ["mm7-ch45", "jaffe6-12.4", "jaffe6-12.5", "jaffe6-12.6"],
    related: [
      "block-ilioinguinal",
      "setup-pediatric-hernia",
      "setup-hypospadias",
      "setup-orchiopexy",
      "setup-kasai",
      "setup-tef-repair",
      "setup-pda-ligation",
      "setup-neonatal-lung-resection",
      "setup-hemorrhoidectomy",
    ],
  },
];

// H-38: where a block has structured fields (content/blockDetails.ts), they lead the quick view and the chapter's
// technique text moves to "learn"; every block also shows the shared local anesthetic panel.
const detailSections = (d: BlockDetail) => [
  ...(d.position ? [{ title: "Position", body: d.position }] : []),
  { title: "Probe and view", body: d.probe },
  {
    title: "What to identify on ultrasound",
    body: d.findOnScreen.map((x) => `• ${x}`).join("\n"),
  },
  ...(d.needle ? [{ title: "Needle", body: d.needle }] : []),
  { title: "Local anesthetic for this block", body: d.localAnesthetic },
];

export const blockEntries: Entry[] = blocks.map((b) => {
  const d = blockDetails[b.id];
  const cov = coverageFor(b.id);
  return {
    id: b.id,
    kind: "topic",
    title: b.title,
    summary: b.summary,
    aliases: [...b.aliases, "regional", "nerve block"],
    sources: [
      ...new Set([
        ...b.sources,
        ...(d?.sources ?? []),
        ...(cov?.sources ?? []),
        ...LOCAL_ANESTHETIC_GUIDE_SOURCES,
      ]),
    ],
    quick: [
      { title: "Indications", body: b.indications },
      // H-28a: regions covered and nerves often spared (M&M 7e ch 46, Barash 9e ch 36); compare in the tool.
      ...(cov
        ? [
            {
              title: "Covers and often spares",
              body: `Covers: ${cov.covers.join(", ")}.${cov.spares.length ? ` Often spares: ${cov.spares.map((g) => GAPS[g].label).join("; ")}.` : ""} ${cov.note}`,
            },
          ]
        : []),
      ...(d
        ? detailSections(d)
        : [{ title: "Ultrasound and needle", body: b.ultrasound }]),
      { title: "Volume", body: b.volume },
      { title: "Choosing the local anesthetic", body: LOCAL_ANESTHETIC_GUIDE },
    ],
    learn: [
      ...(d
        ? [
            {
              // Older pages keep M&M 7e ch 46 text here; newer ones (H-41) carry their own source's landmark text.
              title: b.sources.includes("mm7-ch46")
                ? "Technique (Morgan & Mikhail)"
                : "Landmark technique",
              body: b.ultrasound,
            },
          ]
        : []),
      { title: "Anatomy", body: b.anatomy },
      { title: "Complications and cautions", body: b.cautions },
    ],
    // H-05, H-06: every block page links to the volume planner (agent, volume, fraction of the G-12 maximum), the
    // maximum by weight, and the LAST protocol.
    related: [
      ...new Set([
        ...b.related,
        ...BLOCK_SAFETY_LINKS,
        ...(cov ? ["block-compare"] : []),
      ]),
    ],
  };
});
