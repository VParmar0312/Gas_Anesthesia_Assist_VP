/**
 * B08: words of procedures and body parts that Gas's own content uses (setup titles and aliases, search aliases,
 * checklists), so the board name rule does not take "cleft palate 8mo" for a patient's name. That rule
 * (content/acgme/board.ts nameBeforeAge) and the one for names beside an identifier (S-572) read them. They are kept out of clinicalWords.ts on purpose: the de-identifier and its
 * server copy drop a whole name match that holds one clinical word, so there they would let "Jane Doe Sinus 45M" through.
 * No personal name belongs here.
 */
const PROCEDURE = new Set(
  (
    "surgery procedure procedures approach transfer advancement flap sling prosthesis implants screw retrieval " +
    "resurfacing lengthening debulking anastomosis grafting plating nailing packing mapping stripping stenting " +
    "clipping coiling banding dental dentistry teeth molar molars restorations sinus septal nasal palate cleft " +
    "tongue tonsillar laryngeal tracheal airway epiglottitis parotid thyroglossal cochlear ptosis eyelid " +
    "strabismus orbital retinal corneal glaucoma facial facelift skull scalp skin cranial pituitary ventricle " +
    "hydrocephalus aneurysm avm lumbar cervical thoracic sacral scoliosis disc vertebral spina clavicle humerus " +
    "radius ulna forearm elbow finger fingers thumb carpal scaphoid tendon ligament acl rotator cuff labral " +
    "meniscus patella tibia fibula femur pelvic acetabular calcaneus talus toe leg arm limb achilles nonunion " +
    "malunion osteotomies mitral aortic valve valves tricuspid pericardial pacemaker icd asd vsd tetralogy " +
    "ductus coronary cardiac sternal pulmonary pleural empyema artery arteries arterial vein veins venous " +
    "varicose aorta aaa esophageal gastric pyloric duodenal colorectal rectal anal perianal hemorrhoidal " +
    "gallbladder biliary bile pancreas pancreatic hepatic splenic spleen adrenal parathyroid peritoneal " +
    "diverticulum renal ureteral ureter urethral penile scrotal testicular testis hydrocele varicocele " +
    "hypospadias vaginal ovarian tubal endometrial endometriosis fibroids placenta pregnancy ectopic postpartum " +
    "fetal delivery tumors cancer sarcoma lymphoma teratoma ulcer stenosis rupture dehiscence trauma palsy " +
    "prolapse atresia deformity tube tubes balloon laser expander access burn"
  ).split(" "),
);
export const isProcedureWord = (w: string): boolean =>
  PROCEDURE.has(w.toLowerCase());
