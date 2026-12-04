/**
 * M-05 (blocks part): which H-33 block-selection category fits each adult Jaffe case setup. The block
 * suggestions and their reasons stay in content/blockSelection.ts (each restates a sourced indication); this
 * file only maps setups to an existing category, so it adds no clinical claim. Pediatric setups are left out
 * because the H-33 pairings come from adult sources.
 */
import { blockSelection } from "./blockSelection";

export const setupBlockCategory: Record<string, keyof typeof blockSelection> = {
  "setup-shoulder-arthroscopy": "Shoulder or proximal humerus",
  "setup-rotator-cuff-repair": "Shoulder or proximal humerus",
  "setup-shoulder-instability": "Shoulder or proximal humerus",
  "setup-shoulder-arthroplasty": "Shoulder or proximal humerus",
  "setup-hand-fracture-fixation": "Elbow, forearm or hand",
  "setup-dupuytren-fasciectomy": "Elbow, forearm or hand",
  "setup-finger-joint-arthroplasty": "Elbow, forearm or hand",
  "setup-thumb-cmc-arthroplasty": "Elbow, forearm or hand",
  "setup-rheumatoid-wrist-synovectomy": "Elbow, forearm or hand",
  "setup-hip-fracture": "Hip fracture or hip surgery",
  "setup-total-hip-arthroplasty": "Hip fracture or hip surgery",
  "setup-total-knee-arthroplasty": "Knee arthroplasty",
  "setup-ankle-orif": "Foot or ankle",
  "setup-ankle-arthroscopy": "Foot or ankle",
  "setup-ankle-arthrodesis": "Foot or ankle",
  "setup-total-ankle-replacement": "Foot or ankle",
  "setup-ankle-ligament-reconstruction": "Foot or ankle",
  "setup-transmetatarsal-amputation": "Foot or ankle",
  "setup-mastectomy": "Breast or mastectomy",
  "setup-breast-reduction": "Breast or mastectomy",
  "setup-breast-augmentation": "Breast or mastectomy",
  "setup-chest-wall-resection": "Rib fractures or chest wall",
  "setup-inguinal-hernia": "Inguinal hernia",
  "setup-incisional-hernia": "Midline laparotomy or umbilical hernia",
  "setup-colectomy": "Midline laparotomy or umbilical hernia",
  "setup-small-bowel-resection": "Midline laparotomy or umbilical hernia",
  "setup-cesarean": "Cesarean or laparoscopic gynecology",
  "setup-lap-hysterectomy": "Cesarean or laparoscopic gynecology",
  "setup-lap-myomectomy": "Cesarean or laparoscopic gynecology",
  "setup-nephrectomy": "Open nephrectomy or cholecystectomy",
  "setup-open-cholecystectomy": "Open nephrectomy or cholecystectomy",
  "setup-carotid-endarterectomy": "Carotid endarterectomy",
};

export function blocksForSetup(id: string) {
  const category = setupBlockCategory[id];
  return category ? { category, options: blockSelection[category] } : null;
}
