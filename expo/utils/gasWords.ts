/**
 * S-338: words that are not a person's name when the name rule after the age meets them (content/acgme/laterNames.ts):
 * words Gas's own pages use at least twice in lower case or in a page title or search word (counted 22 Dec 2026), and,
 * added by hand, the short forms, drugs, devices, rooms, staff titles, eponyms and history words residents write. The
 * setup names, clinicalWords.ts and procedureWords.ts are read beside it and are not repeated here. The de-identifier and
 * its server copy read it too: beside an identifier (S-572) and, since S-427, at either end of what a shape rule takes, where
 * a word of this list stays. So a surname added here is kept in "Smith 45F", unless a list of names holds it too. A word
 * missing here can be taken for a name, so add the missing procedure, drug or device word rather than a rule. No common
 * surname belongs here unless it is also in laterNames.ts ALSO_A_NAME.
 */
const WORDS =
  "a-line abciximab abdominis abducted abg abi abilify ability abl ablates able abnormalities abnormality abolish " +
  "abolishes abrupt abscesses absolute absorbent absorptive abx acb accept acceptable accepted accessible " +
  "accident accompany according accordingly account accumulate accumulates ace acetazolamide acetylcholine " +
  "achievable achondroplasia acidic acidotic acls acquired across action actions activate activator actively " +
  "activities activity acts actual actually acutely acyclovir adalimumab adapter adderall adding additional " +
  "additive addons address addressed adductors adductus adenocarcinoma adenoids adenomas adequately adhd adhere " +
  "adipose adjunct adjuncts adjust adjusted adjustment adjustments adjuvants administer administered admissions " +
  "admit admitted admixture adopted adrenaline adrenergic advances advancing advantage advice advil advise " +
  "advised advises advisory aeds affected affecting affects afferent aflutter afternoon agent ages agitated ago " +
  "agonist agonists agreed aicd aids aiming aims airing airplane airvo aki akin akinesia akovaz alarm alarms alba " +
  "albumin albuterol alcohol alcoholic alcoholism aldrete alert alertness alfa alfenta alfentanil algorithm " +
  "algorithms align aligned alignment aline alines alkaline alkaloids alkylating allergic allergies alloderm " +
  "allow allowable allowed almost alongside alopecia alprazolam als also alteplase alter altered alternating " +
  "alternatives although always alzheimer alzheimers am amaurosis ambien ambient ambulance ambulates ambulatory " +
  "amicar amidate aminocaproic aminoglycoside aminoglycosides aminolevulinic aminosteroid amiodarone " +
  "amitriptyline amlodipine ammonia amnesia amnestic amniotic among amount amounts amoxicillin amphetamines " +
  "ampicillin amplitude ampule amputations amulet amylase analgesic analgesics analyses anaphylactoid anastomoses " +
  "anastomotic anatomy anc ancef anchor anchors andexanet anechoic anectine anesthesiologists anesthesiology " +
  "anesthetized aneurysms angina angio angiogram angios angiotensin angular anion ankles annular annulus " +
  "anomalies answer answered answers antacid antagonist antagonists antagonize antecubital anteriorly " +
  "anterolateral anteromedial anteromedially anteroposterior anthracyclines antiarrhythmic antiarrhythmics " +
  "antibiotic antibodies antibody anticholinergics anticholinesterases anticoagulant anticoagulants " +
  "anticonvulsant antidepressants antidote antidysrhythmics antiemetic antiepileptic antifibrinolytic " +
  "antihistamine antihypertensives antilymphocyte antiplatelet antiplatelets antisialagogue antithrombin " +
  "antithrombotic antithyroid antrum anuric anxiety anxiolytics anyone anything aortobifem aortocaval aortogram " +
  "apart aperture apex apfel aphasia aphonia apixaban apl aponeurosis app apparent appears appendage appendix " +
  "applicable approaching appropriately approved approximately appys apr aprepitant april aptt aqueous arabic arb " +
  "ards areas areola arf argatroban argue aripiprazole ariscat arise arises arithmetic arixtra arndt arom arrange " +
  "arranged array arrested arrests arrival arrive arriving art art-line arteriogram arthrex arthro arthropathy " +
  "articulating artifact arytenoids asap asc aseptic aside asis asking asks asplenia assault assay asserted " +
  "assignments assistant assisting assistive associations assumed assumes ast asthma asthmatic asymmetry " +
  "asymptomatic atelectasis atenolol atheroma atherosclerosis ativan atlanto atm atmospheric atomizer " +
  "atorvastatin atracurium atraumatic atrophic atrophy atrovent attached attempt attempts attending attendings " +
  "attenuates attractive auditory aug augmented august aureus auricular authors autism autistic autoimmune " +
  "autologous automated automatic availability avascular avastin average avf avfs avg avn avnrt avoided avoiding " +
  "avulsion aware awareness awkward axb axfem axial axillae axillobifem axis axonal azathioprine aztreonam " +
  "background backstop baclofen bacteremic bactroban badly baep baer baffle bag bags bair bal balanced ball " +
  "balloons bandage banded bands bang bank banked barbiturate barbiturates bare barium baroreceptor baroreflexes " +
  "barotrauma barrett barretts bars bartholin bartholins bascom baselines basic basis batch baths battery bay " +
  "bays beachchair beam beanbag bear bearing beat beats becker beckwith become bedbound been begin begins " +
  "behavior being belladonna bells belly belmont benadryl bench bending beneath benefit bent benzocaine " +
  "benzodiazepine benzodiazepines benzoin benzos benzyl bera bernese beside beta betadine betamethasone biased " +
  "bicarb bicaval bicitra bicoronal bid bigger bike bilirubin bimalleolar binder binding binds bioavailability " +
  "bioglue biomarkers biomet biopsies biplanar births bis bishop-koop bitemporal biting bivalirudin bkas " +
  "bladder-neck bladders blade blades blakemore blamed blank blanket blankets blebs bleeder bleeders blender " +
  "blepharoptosis blind blinded blindly blindness blinds blocked blockers blocking bloodless bloody blow blowing " +
  "bloxiverz blunts blurred blurs bnp board boards boari bohr bolster bolsters bony book books borderline borders " +
  "bosniak botox bottom botulinum bougies bounded bounds bovie bovine boxed boy boys bpd bpd-ds bph bppv brace " +
  "braces brachialis brachioradialis brackets brady bradyarrhythmias bradydysrhythmias branches brazilian brca " +
  "breakdown breaks breakthrough breasts breath breathers breathlessness breaths breech brevibloc brevital bridge " +
  "bridging bridion briefly bright brilinta brings broad broken bronchi bronchiectasis bronchitis bronchodilate " +
  "bronchodilator bronchodilators bronchodilatory bronchogenic bronchoscopes bronchospasm brought bruising bruit " +
  "bruits bubble bubbles buffered build builder building built bulbar bulky bump bun bundle bunion bunionette " +
  "bunions bupi buprenorphine bupropion buried burkitt burkitts burned burning bursa bursts butorphanol buttock " +
  "buttocks button buttons buttressed butyrophenone bwt bx bypasses c-arm caa cables cachectic caffeine cage " +
  "calcaneocuboid calcified calculated calculator calculators caliber calibrated call calls camp campus can't " +
  "canals cancel cancellous cancers candidate candidates cane cangrelor canister cannabis cannula cannulas " +
  "cantholysis canthoplasty canthotomy cantonese cap capability capillary capnogram caps capsule capsules capture " +
  "car carbamazepine carbohydrate carbon carboplatin carboprost cardene cardia cardio cardiogenic cardiomems " +
  "cardioplegic cardiorespiratory cardiotoxic cardiotoxicity cardiovascular cardiovert caregiver carm carpi " +
  "carried carrier carriers carries carrying cart cartilages carvedilol cat catalog cataracts catastrophic " +
  "catches category catheterize cathlab cattell-braasch caudad caught caused causing cautions cautious cautiously " +
  "cava cavae cavities cavity cbc cbd ccb ccu cdiff cecum cefazolin cefotaxime cefotetan cefoxitin ceftriaxone " +
  "cefuroxime ceiling celebrex celecoxib celiac cellcept cells cellsaver cemented cementing cementless centers " +
  "centimetres centrally centres centrimag cephalad cephalic cephalosporin cerebellar cerebrovascular certain ces " +
  "cesareans cfs chadvasc chagas chain chance changed changer channel chapter chapters character characters chart " +
  "chase cheat checkbox checking checklist checklists checkout cheek chemical chemistries chevron chewing " +
  "childbearing chips chloraprep chlorhexidine chloride chlorpropamide choices choking cholangitis cholecystitis " +
  "choles choley cholinesterase chondritis choosing chopart choroidal chromosomal chronically chronotropy " +
  "chylothorax cicu cilostazol cimetidine cipro ciprofloxacin circ circle circs circuits circular circulating " +
  "circulator circumference cirrhosis cis cisatra cisplatin cisterns citalopram cited cites citrate ck cka ckmb " +
  "clamps class classes classically claustrophobic clavipectoral clean clear clearance cleared clearly clears " +
  "clearsight clefts clevidipine cleviprex click clinda clindamycin clinical clinically clinicians clip clipped " +
  "cll cloacal clock clockwise clonazepam clonidine clopidogrel closely closer closes closest clot clots clotted " +
  "clotting cloud clubbing clubfoot cluster cmac cml cmp cmr cms cns coags coagulopathies coban coccyx cockcroft " +
  "code codeine codman coefficient coexist coexisting coflex cohort coil coiled cold collagen collapsed collapses " +
  "collapsing collar collaterals collect collecting collections colli colloid colo colonized colonoscopies " +
  "coloplast color colos colpo cols coma combative combinations combines combining combustible comfort " +
  "comfortable commands comment comments commoner commonly communicate communicating comorbid companion compare " +
  "compared comparing comparisons compartments compensatory complains completed completely completes complicate " +
  "complicating complications component components compound compressed compressible compressing compressions " +
  "compromise compromises compromising computed concealed concentrate concentrations concern concerns concorde " +
  "concurrent condylar conflict confused conjunctiva connect connections connector connectors conscious " +
  "consciousness consecutive consensus consent consented conservative considerably considerations consistent " +
  "consistently constant constants construct consult consults contain container contains contaminated content " +
  "contents context contexts continues continuing continuity continuously contoured contraceptives contracted " +
  "contraindicate contraindicates contraindications controversial contusions conus conventional conversions " +
  "converting convex cool cooled cooling cools coordinate copy coracobrachialis coracoid cordis coreg corevalve " +
  "cormack cornea coronaries coronoid corpectomy corpora corrected corticosteroid corticosteroids cortisol coseal " +
  "cosmesis cosmetic cost costal costotransverse cotton coude coudé cough could coumadin counsel counted " +
  "countries course courses cov coverage covered covers covid cox-maze cpd cpk cpr crani craniotomies cranium " +
  "crao crashes crbsi cream crease creates creatinine credentialed creep crestor crests crf cricopharyngeal crnas " +
  "crohn crohns crosses crossing crossmatched croup crowns crp crps crrt crush crushed crusting crutches " +
  "cryoprecipitate cryotherapy csm cta cts cubitus cuffml cumulative cup curette current curve curved curves " +
  "curvilinear cusa cushings cushioned cutaneous cutoff cutouts cuts cva cvicu cvl cvvh cx cyanide cyanotic " +
  "cyclobenzaprine cyclopentolate cyclophosphamide cyclosporine cyklokapron cylinder cylinders cymbalta cystitis " +
  "cystocele cystogram cystolitholapaxy cystoscopic cystoscopies cysts cyto cytotec dabigatran dacron dacryo " +
  "damaged damus-kaye-stansel dandy dangerous dantrium dantrolene dapt dark dartos das dasi date dated " +
  "daunorubicin davinci davol day daytitlein dbp dcis ddavp ddd deaf deaths deaver debated debility debride " +
  "debrided debulk dec decade decadron deceased december decide decided declare declared decline declined declot " +
  "decompensated decompressed decompresses dedicated deepen deepening deepens deeper deeply defasciculating " +
  "default defer deficient definitive deflate deformities dega degenerative dehydrated delaying delays deleted " +
  "deletes deliberate delicate deliver deliveries delivering delivers delta deltoid deltopectoral demands " +
  "dementia demerol denies dense densely denser dentate dentist dentures dep depakote depend dependant dependence " +
  "depending depleting deploy depolarizing depomedrol deposit depress depressants depressed depuy dequervain " +
  "dermabond dermatomes dermis dermoid des descemet describe described describes desflurane desiccated desired " +
  "desirudin desmopressin desufflate detached detail details detect detects determined develop development " +
  "develops devices devitalized dex dexcom dexmed dextrocardia diagnosed dialyzed diameter diameters diarrhea " +
  "diathermy diathesis diazepam dibucaine diclofenac dictated did died dieps differ differences differential " +
  "differs difficulty diffuse digitalis digitorum digits digoxin dilantin dilates dilaudid diltiazem diluent " +
  "diluted dilutes dilutional dim diphenhydramine diplopia diprivan dipstick dipyridamole directly " +
  "disarticulation discard discharged discogram discomfort discouraged discs discussed diseased dislodge " +
  "dislodged dislodgement dislodges disorder displaced displacing dispo dissected dissecting dissociative " +
  "distance distend distinct distinguish distress disturbance diurese diuresis diuretic diverticula " +
  "diverticulitis diverting divide divides dividing divisions dizziness dizzy dka dmard dmek dni doac dobutamine " +
  "documented documenting doing domain dome donation donor donors dorsalis dorsum dos dosa dosed doubles doubling " +
  "doubt doubtful downs downward doxapram doxorubicin dr draf draft drapes draping draw drawing dressings drier " +
  "drifts drilled drink drinker drinkers drinking drinks drip drips drive driven driver drives driving droop " +
  "droperidol dropped drops drowsiness dsaek dtp dtr dts duchenne ducts due dulaglutide duloxetine duplicate " +
  "dupuytrens dura duragen duramorph dvts dwarfing dwi dx dyed dyes dysesthesia dyspareunia dysphagia dyspnea " +
  "dyspneic dysrhythmia dysrhythmogenic dystonia dystrophies dz eagle eardrum earlier earliest ease eases easier " +
  "easiest east eating ebl ebv ecc ecf echinacea echo echoes echothiophate eclampsia ecog ectopics ecv edematous " +
  "edentulous edge edh edoxaban edrophonium educational edv eeg efast effaced effect effectiveness efferent " +
  "efficacy effient effort egds egfr either eka elap elastics elastomeric elbows electrocautery electrode " +
  "electrodes electrohydraulic elevated elf eliquis elixir elliptical else elsewhere email emboli embolus emend " +
  "emerge emetogenic eminence emla empagliflozin emphasize emphasizing empirically emptied emptying emr enbrel " +
  "encased encourage ended endo endocarditis endoleak endologix endometrium endophthalmitis endopulmonary " +
  "endorsed endoscopically endoscopies endoscopist endothelium endpoint ends energy engorged engorgement enhance " +
  "enhanced enlarge enlarged enlargement enlarges enoxaparin ensure enter entered entering enteropathy entire " +
  "entirely entrain entrapment entresto entry enucleations enzymes eos eosinophilia ephed epi epicondyle " +
  "epidermoid epidurally epidurals epifix epigastric epiglottis epileptic epilepticus episode epispadias " +
  "epistaxis epithelialized epithelium epley epoprostenol eps eptifibatide equalized equals equianalgesic " +
  "equivalence equivalent er erase erector ergonovine erode error errors ertapenem esbl esc escalate escalating " +
  "eschar escitalopram esi esld esmarch esophagram esp espb esr essential essentially essex-lopresti essure " +
  "establish established esterase esterases estimate estimated etga ether ethibond ethmoid etoh euvolemia " +
  "euvolemic evacuate evaluate evaluated evening events everyone evicel evidence evisceration evoked evolut " +
  "evolving exacerbations exact exactly examine examples exams exceed exceeded exceeds excellent excelsius except " +
  "exceptions excerpt excessive exchanger exchanging excise excises exclude excludes excreted exercise exertional " +
  "exhale exhaled exhausted exist existing exists exlap expanding expands exparel expectancy experience " +
  "experienced expert expiratory expired explicit explicitly explore explored export expose exposed expressed " +
  "exsanguinate exsanguinating extendable extending extends extensions extensors extent exteriorized extinguisher " +
  "extract extractor extradural extrahepatic extraocular extrapyramidal extravesical extremes extruded extubated " +
  "extubating eylea facility factor factors fade fades fail fallen familial family famotidine fan farxiga fascia " +
  "fascicles fashioned fasted fatal father fatigue favorable favored favors feasible features feb febrile " +
  "february fed feed feedback feeder feeds feel feil fell fellow fellows felt female fembypass femfem femoris " +
  "fempop fena fenestrates fenfluramine fent fertility feso fever fevers fewer fewest fhx fiber fibers " +
  "fibrillating fibrin fibrinolytics fibroid fibromyalgia fibrous fibtem fibular ficb fifth figure figures file " +
  "filed filing filled filler filling film films filter finasteride find findings finds fine fingerbreadths " +
  "finish finished fires firm firmly fissure fistulogram fits five fixture flacc flagyl flare flashlight flavum " +
  "flex flexors flexure flight float floated floating flomax flood floseal flotrac flowing fluconazole flumazenil " +
  "fluoride fluoro fluoroquinolone fluoxetine flushes flushing flutter fmt fna fnb foam foci foil folate folds " +
  "foley following fondaparinux font footprint foramina forane forbid forceful forcefully forceps foreach " +
  "foreskin form formal former forms formula formulas fornix forward fosaprepitant fosphenytoin fournier " +
  "fourniers fowler-stephens fractions fractured fragment fragmented fragmenting freed freely frenulum frequency " +
  "fri friday frontalis fructose fsbg ftt fulminant functional functioning fundal fundus fungal fuo furosemide " +
  "fusiform fusions future fvc fxs gabapentin gabapentinoid gagging gain galeazzi gallstones ganglia gangrene " +
  "gant gaps garlic garments gaseous gastrinoma gastritis gastroc gastroenterologist gastroesophageal " +
  "gastrointestinal gastrojejunostomy gault gauze gave gbm gbs gcs gelfoam generalize generalized generally " +
  "generated generic generous genetic genetics genicular genitalia genitals genitofemoral gentamicin gentleman " +
  "get gib ginkgo ginseng gips girl girls given giving glance glands glasses glipizide global globus glottic " +
  "glottis glp glucagon glucocorticoids gluconate glucuronide gluteus glycine glyco glycogen glycol glycoprotein " +
  "gnb goals goldenhar goldilocks gone gore gore-tex got gout grade gradual gradually grafted gram grams grand " +
  "granulomatosis grasping gravity greater greenhouse grid grip groins groove group groups growing grows gsw gtt " +
  "gu guarantee guaranteed guarantees guardian guedel guidance guideline guidelines guides guidewire guillain gum " +
  "gums gunshot gurney gut guy guyon gyne gynecology habits had hair haldol half hallucinations hallucis hallux " +
  "halo halogenated haloperidol halve hammertoe hammertoes hamper hampers hamstring hamstrings handed handoff " +
  "handover hang hanging hangs hap happen happened happens hardware harm harmonic harvest harvested harvesting " +
  "has hashimoto hashimotos hasson having hazardous hbv hcc hcg hctz hcv hd hdl he headache headlight headrest " +
  "heads heal healing hear heartburn heartmate heated heels heineke-mikulicz helmet help helped helper helpful " +
  "hemabate hemangioma hematemesis hematochezia hematocrit hematologist hematology hematomas hematuria heme " +
  "hemidiaphragmatic hemihypertrophy hemilaminectomy hemimelia hemiparesis hemiparetic hemipelvectomy hemiplegia " +
  "hemo hemodialysis hemodynamic hemodynamically hemoglobin hemolytic hemopericardium hemophilia hemoptysis " +
  "hemorrhoid hemorrhoids hemostat hemostatic hemovac hep hepatis hepatitis hepatobiliary hepatopulmonary " +
  "hepatorenal hepatotoxicity hepb hepc her here hereditary hernias heroin hers hetastarch heterotopic " +
  "hexafluoride hfno hfpef hfref hgb hgba hiatus hide hides hidradenitis highrisk hilum him hinder his histamine " +
  "histology historical historically hiv hives hld hlh hoarseness hockey hodgkins holder holding holds holes " +
  "homeless honeycomb hook horizontal hormonal hormone horseshoe hose hoses hospital hospitalist host hourly hpi " +
  "hpv hsg hsv ht hts hub huge hugger humalog humans humidifier humidify humira huntingtons hurt hurts hus hutch " +
  "hwr hyaluronidase hybrid hydralazine hydro hydrocephalic hydrochlorothiazide hydrocodone hydrocortisone " +
  "hydrodissect hydrolyzed hydronephrosis hydrophilic hydrops hydrothorax hydroxide hydroxylase hyoscyamine " +
  "hyperalgesia hypercalcemia hypercoagulability hyperechoic hyperextended hyperflexion hyperglycemia " +
  "hyperlipidemia hypermagnesemia hypermetabolism hypernatremia hyperoxia hypersensitivity hypersplenism " +
  "hypertonic hypertrophied hypervolemia hypnotic hypnotics hypo hypoalbuminemia hypobaric hypoechoic hypogastric " +
  "hypoglossal hypoglycemia hypokalemia hypomagnesemia hypopharynx hypoproteinemia hypotensive hypothyroid i-gel " +
  "iatrogenic ibs ibuprofen ibw ica icb icds ice icpc idarucizumab identified identifier identifiers ids igel ih " +
  "ild ileojejunal ileum iliaca iliacs iliacus iliopsoas iliopubic illness imbricated immediately immobility " +
  "immobilized immune immunocompromise immunocompromised impacted impair impairment impairs impedance impede " +
  "impella impending important impossible impotence improved improvement imv inability inactive inadequate " +
  "inadvertent inapsine incarcerated incentive inch inches incidence incised incisions include included includes " +
  "incompetence increase increased increases increasing increasingly increment incrementally increments " +
  "independent independently indicated indicates indications individual individualized indocyanine indomethacin " +
  "induces inducibility indwelling ineffective inevitable inf infancy infarct inferior inferiorly inferolateral " +
  "inferomedial inferred infiltrated infiltrates infiltrations inflamed inflated inflating influenzae infra " +
  "inframammary infraorbital infrarenal infratemporal infraumbilical infundibular infuse infused inhibit " +
  "inhibitor inhibitors inhibits initial inject injectable injecting injector injure inlet inline inner " +
  "inodilator inotrope inotropic inotropy inpatient inpatients inpt inputs inr insensitive insert inside " +
  "insipidus inspect inspiratory inspire inspired instructions insufficient insufflated insulated insulin intact " +
  "intake integra intended intensifier intensive interactions interactive intercarpal interchangeable intercostal " +
  "intercostobrachial interfere interference interfering intermediate intermedius intermittent intermittently " +
  "intern international interns interosseous interpreter interrogate interrupted interspinous interstim " +
  "intertroch intervals intervertebral intimal intolerance intolerant intoxicated intraabdominal intracapsular " +
  "intradural intragastric intralipid intramuscular intramuscularly intramyometrial intranasal intraoral " +
  "intraparenchymal intrapleural intrathecally intrathoracic intrauterine intravenous intravenously intravesical " +
  "introduce introducers intub intuitive invalid involve involvement involving iodide iodinated iodine ioh " +
  "ioneuro ions ios ipack iphone ipmn ipratropium ipsilateral irb iron irradiated irregular irrigate irrigated " +
  "irritability irritant isb ish islet iso isobaric isoenzymes isoflurane isoperistaltic isovolemic issues istent " +
  "itb itching item items iud iugr iup ivda ivdu ivig ivp jacket jackson-pratt jan january jardiance jaundice " +
  "jaws jehovah jehovahs jejunal jejunum jelly jets join joins jolt jp judged judicious jul july jun junctional " +
  "june juvederm juvenile jvp kappa karydakis kawasaki kcentra keloid kenalog kengreal keppra kerlix ketalar keys " +
  "keytruda kick kid kids kilogram kind kinds kinetics kinked kirschner klippel klonopin knees known knows kub " +
  "kyphon kyphosis kyphotic l&d lab label labeled labeling labelled labels labetalol labial laboratory labs " +
  "lacking lacrimal lactam lactate lactated lactic lactulose ladds lady lagophthalmos lags lambdoid lami lamina " +
  "laminae laminaria laminotomy lamotrigine landing landmarks lantus lapappy laparo laparoscopies lapchole " +
  "lapidus laps largely lariat laryngofissure laryngoscopic lasix lasting lasts lata late latency laterally " +
  "laughing lavaged layer layered layers lbo lbp lbw lcis lcl ldh leading leads leaflet leaked leaking leaving " +
  "lecithin led lefort1 legend legg lehane lemon lengthened lengthens les lesioning lethargy letter leukocytosis " +
  "leukopenia levaquin levator leveen levelone levetiracetam levobunolol levobupivacaine levophed levothyroxine " +
  "lexapro lfa lfts lhc liberal library lidco lido lids lies lifelong lifetime lifted lifting lifts ligaments " +
  "ligamentum ligasure ligate ligature lighted lighten lightwand likelihood likely limberg limbus lime limiting " +
  "limits linac linear lingering lingual lingula linzess lipid lipitor lipoma lipomas lipophilic liposomal " +
  "liquids liraglutide lisinopril listed listen listening lists lit lithium litholapaxy lithotrite lived lives " +
  "living lle llq lmp lmwh loa loaded loading loc locally locate locations lock locked lockout loculations log " +
  "logged logs lol longest longus looked loops loose loosen lopressor lorazepam lordosis losartan losing lot " +
  "lotus loudly loupes lovenox lowered lowers lowest lpm lps lr lubricant lubricated lucentis ludwig ludwigs lue " +
  "lumborum lumens lupus luq luque lvef lvh lying lymphadenopathy lymphatics lymphocele lyrica lysine macintosh " +
  "macroglossia macs made mag magec magill magnet magnetic magnitude maintained maintains maintenance maisonneuve " +
  "making mako malalignment male malecot malignancy malignant mallampati malleolar malleolus mammary mammo man " +
  "managed mandarin mandate maneuvers mangled manipulated manometry manually manubrium manufacturer maoi maois " +
  "mapleson maps mapse mar marcaine march marfans margin margins marijuana marked markedly marker marking " +
  "markings marlex masimo masked massage masseter mastec mastoid matches matching mater matter mattox mattress " +
  "mature maxfax maxillofacial maximal maximum maximus mayfield mayo maze mb mcbride mcc mccoy mch mcv md mds me " +
  "meal meanwhile measure measured measurement measurements meatus mechanics mechanism meconium med medialis " +
  "medically medications medicine medicines medicolegal meds medtronic meek meet meets mel melanoma melatonin " +
  "melena member memory meniere menieres meningiomas meningitis meningococcal meniscal mental mepilex mepitel " +
  "mepivacaine meq mersilene mesenteric mesentery mesoappendix met meta metabolic metabolism metabolite " +
  "metabolites metabolized metabolizers metaphyseal metaphysis metastasis metatarsal metatarsus meter metformin " +
  "meth methacrylate methadone methemoglobin methemoglobinemia methergine methimazole methocarbamol method " +
  "methods methotrexate methyl methylphenidate methylprednisolone meticulous metoprolol metronidazole mets " +
  "mezlocillin mgmt mgus mic-key micra microdebrider microdisc micrognathia microscopic micu mid midaz midpoint " +
  "midshaft midway might migraine migraines migrating milder mildly milk mill milligan-morgan mimic mimics mind " +
  "mine mini-cex minidose minimize minimizing minimum miniplates minnesota miosis mirena misc misleads mismatch " +
  "misoprostol miss misses missing mist mitomycin mitraclip mivacurium mix mixed mmhg mmol mmse mo mobile " +
  "mobility mobilize mode model moderately modestly moment moments mon monday mono monoblock monoclonal monocryl " +
  "monograph monoxide monteggia monthly montreal morbid morbidity morcellated morning moro mos mosm mother " +
  "motorcycle motrin mounjaro moved movements mpn mrcp mrm mrs mrsa msk msmaids mssa mtp mua " +
  "mucopolysaccharidoses mucus multi multicenter multiply murmur muscarinic muscles musculocutaneous " +
  "musculoskeletal mustard mvc mx my myalgia myalgias myasthenics mycophenolate myelopathy myocarditis myocardium " +
  "myoclonus myocutaneous myoglobinemia myomas myopathies myopathy myopia myotonia myringotomies n/a nadir nafld " +
  "naive nalbuphine naloxone naltrexone name named names naming naproxen narcan nard nares narrower narrowing " +
  "nasally nash nasogastric nasopharyngeal nasopharynx native nausea navio ncs nearby neb nebs nebulized " +
  "nebulizer necessary necks necrotic negative neglected negligible neo neoaorta neonatology neostig neostigmine " +
  "nephro nephropathy nephrotic nephrotoxicity neurapraxia neurofibromatosis neurolept neurologic neurological " +
  "neurologist neurology neurontin neuroradiologist neurosurgeon neurosurgical neurotoxic neutrophils nevus " +
  "newborn newborns newer nexplanon next nexterone nfl ngt nicardipine nifedipine night nimbex nimodipine nims " +
  "nipple nippv nipride nirs nitrates nitro nitrogen nitroglycerin nk nka nodal nodule nodules nonabsorbable " +
  "nonadhesive noncardiac noncompliant nondependent nondepolarizers nondepolarizing nondisplaced nondominant none " +
  "nonfunctioning nonischemic nonobstetric nonoperated nonoperating nonoperative nonopioid nonopioids " +
  "nonrandomized nonreassuring nonrheumatoid nonsurgical nontriggering nonvascular nonverbal noon nor nora " +
  "noradrenaline norco norepi normalize normalized normally normeperidine normoglycemia normosol north norvasc " +
  "nos notch notes notice noticed nov novasure november np npa npc npm npwt nsaid nsclc nsicu nsr nstemi nsvd nt " +
  "ntnd null numb number numbered numbers numbness numeric nurse nursing nutritional nuvasive nvd nylon nystagmus " +
  "o-arm oa ob obeying obgyn objects obligatory oblique obliques obs obscures observed obstetrician obstetrics " +
  "obstructing obstructs obtain obtained obtunded obturator occ occasional occasionally occiput occlude occluded " +
  "occludes occluding occur occurred occurs oct october ocular oculi oculorespiratory oddi odds odontogenic odor " +
  "offer offers offices offset offsite ofirmev ogt ohs oil ointment olanzapine olecranon oligemia oliguria " +
  "omentum omeprazole omfs omit omm ommaya omnipod oncologist ondansetron ongoing onlay online onpage onq onset " +
  "onto oocytes oohca oozing opa opdivo operator ophthalmia ophthalmic ophtho opo opposite ops optho optic " +
  "optical optiflow optimal optimize optional orally orbicularis orbits order ordered orders organisms organs " +
  "oriented orifice orifs origin original orlistat oro orogastric oropharynx orphan ors ortho orthopaedic " +
  "orthopnea orthopod orthostasis orthostatic orthostatics oscillator osgood osh osler osmolality osmotic osteo " +
  "osteoarthritis osteopenia ostial others otitis our outcomes outer outlast outlets outline outpt outward " +
  "outweigh oval ovaries overall overcome overdose overestimates overgrowth overheating overrotating oversewn " +
  "overstates overstitch overweight owed oxidizer oximeters oximetry oxybutynin oxycodone oxycontin oxygen " +
  "oxygenating oxymetazoline ozempic ozone pac paced pacemakers pacer pacerone packet paclitaxel padded paddle " +
  "paddles padss pages paget pah pairs palatal pale palm palmaris palpable palpates palpitations pancuronium " +
  "panel pannus pantoprazole papaverine papilla papilledema papillomas paps papvr para paraaortic paracervical " +
  "paralysed paralytic paralytics paramedian paraneoplastic parapatellar paraplegic parasagittal paratracheal " +
  "paravalvular parent parenteral parents paresis paresthesia parietal parkinsonism parkinsons paroxysmal pars " +
  "particular particularly parts parturient parturients passed password pasted pat patched patches patchy patency " +
  "pathologic pathology pathways paused pbw pcn pcos pct pcwp pds pdt peak peaked peaking pec pecs pectoral " +
  "pediatrician pediatrics pedicles pedis peds pegj pej pencil pending peng penicillin penis penrose pepcid perc " +
  "percent percentage percocet percutaneously perfield perfluoropropane perforators peri pericapsular pericardium " +
  "pericranial pericranium perineum period periodically periop perioperative perioperatively periorbital " +
  "periosteal periosteum peripherally periprosth perirectal peritoneovenous periumbilical perivalvular perm " +
  "permitted persist persistently persisting persists person personnel perthes pet petechiae petroleum peyronie " +
  "peyronies pfa pfts pgy phalanx phantom pharmacokinetic pharmacokinetics pharmacy phase phasix phenazopyridine " +
  "phenergan phenomena phentermine phentolamine phenyl phenytoin phimosis phn phone phosphatase phosphate " +
  "phosphodiesterase photophobia phrase phrenic phx physical physician physicians physics physis physostigmine " +
  "pia picc picco pid piece piecemeal pierces pih pillars pillows pilocarpine pilon pilonidal pink pinned piped " +
  "pipj piriform pitocin piv pivs placebo places placing plafond plagiocephaly plain planes planner plantar " +
  "plaque plasma plasmajet plasmalyte plastics platelet platysma plavix play pletal pleuritic pleuritis pleurx " +
  "plica plts plugging plural pm pmh pna pneumo pneumonia pneumonitis poc pocd pocket pocus pod point pointes " +
  "points pole policy pollicis polyangiitis polycystic polydactyly polydipsia polysplenia polytrauma poms ponte " +
  "pool pooled poorer poorly populations porta portals porth positional positioned positions poss postanesthesia " +
  "postauricular postdural posteriorly postobstructive postpone postponing posts postsurgical posttraumatic " +
  "postural posturing potency potent potential potentials potentiate potentiates pounds pour povidone power pox " +
  "ppd ppi practical practice practiced pradaxa prasugrel pratt praxbind preanesthesia preauricular precedex " +
  "precepted preceptor precipitate precipitates precise preclampsia preconditioning predictable predictably " +
  "predictors predicts predisposes prednisone preemptive preexisting preferences prefers preformed preg " +
  "pregabalin pregnancies preloaded premedicate premedicated premixed preoperative prepalatal preparations " +
  "prepare prepared preparing preperitoneal preps prerenal prescribed prescriber prescribing preselected present " +
  "presented presenting presents preservative preserved preserves preset presets press pressed pressing pressor " +
  "pressurized pretracheal pretreatment prev prevented prevents prevertebral previa preview previous prewarming " +
  "prilocaine prilosec primarily prime primed print prints prn pro prob probable probe problems probnp proc " +
  "procainamide procaine procedural proceduralist proceed process processes procured procurement product profile " +
  "prognosis prograf program progress progressive projectiles prolene prolong prolonged prolonging prolongs prom " +
  "promethazine prominence prominences promote prompt prompting promptly prompts prongs pronounced proof proper " +
  "properties proph prophylactic proportional proppr propranolol proptosis propylene propylthiouracil pros " +
  "proseal prostaglandin prostatic prosth prosthetic protected protein proteinuria protek prothrombin proto " +
  "protocol protocols protonix prototype proven provide provided provider provides provoke provokes proximally " +
  "proximity prozac prune pruritus psa psc pseudoaneurysm pseudocholinesterase pseudomeningocele psg psh psi psig " +
  "psoriasis psvt psych psychosis pta ptca pts ptsd ptt ptx puberty pubic pubis published pud pudendal puff puffs " +
  "pulling pullout pulm pulmonale pulmonic pulmonologist pulmonologists pulsatile pulsed punch puncturing pungent " +
  "pupil pupils pure purse purulent push pushes pushing putti-platt putting pvb pvc pvcs pvt pyelo pylori " +
  "pyonephrosis qhs qid ql qtc quad quadratus quadriplegia quadriplegic quality quantitative quarter quelicin " +
  "quervain questionable questioned questions quetiapine queue quick quicktrach quiet quinton quotes racemic rad " +
  "radfreq radialis radiant radiculopathy radio radiologist radiotherapy radioulnar rads ramus randomized raney " +
  "ranges ranitidine ranula ranulas rapidly rarer rasc rash ratios raw raynaud raynauds rays rbbb rca rds rdw " +
  "reachable reached reaches reaching reactivity read readable readback reading readings reads reamed " +
  "reanesthetize reapproximated reason reasonable reasons reassess reassurance reassuring reattached rebleed " +
  "rebleeding rebound rebuilt recall receiving receptor receptors rechecked recipient reclamp recoil recommend " +
  "recommends reconstructed reconstructive record recorded recordings records recovered recovers recruit " +
  "recruitment rectally rectangular rectocele recurrence recurrences redebridement redetachment redirect redone " +
  "redose redosed redosing redraped redraping reduces reducing reductions redundant rees reexpand ref reference " +
  "references refers reflected reflective reflects refusal refused regardless regimen regimens region regions " +
  "reglan regular regularly regurgitant rehab reimplanted reinflate reinforce reinforcement reinsert reinsufflate " +
  "reintubate relative relaxing releasing reliable reliably relief relieve relieved relieves remain remains remi " +
  "remicade remimazolam remote removed removes removing renally rendu renovascular reopen reopened reoxygenate " +
  "repacking repaired repeatable repeatedly repeating reperfuse replaces replacing replete reporting reports " +
  "repositioning reprep reproduced reproductive require requirement requirements requires rerupture resect " +
  "resected resecting resects resembling reserve reserved reserves reservoir residency resident residents resist " +
  "resistant resists resolve resolved resolves resorbable resort resources resp respond responding responses " +
  "responsible responsive restart restarted restarting restenosis resting restless restlessness restore restored " +
  "restores restoring restrained restraints restricted restrictions rests restylane result results resume " +
  "resuscitated retaining retching reticulum retina retinaculum retired retracted retractions retractor retrieved " +
  "retroperitoneum retrosternal returned returns retzius reuptake rev reveal reverses reversible reviewed reviews " +
  "revised revisions rewarming rezum rhabdomyosarcoma rhc rhd rheumatic rheumatologic rhomboid rhonchi ribs ridge " +
  "rigidity rij rim ringers rings rinse riociguat riskier risky risperidone ritalin rivaroxaban rives-stoppa rle " +
  "rlq robinul robo roc rocc rock rods role roles rolled rolls rom romazicon roof rooms rootlets roots ropi ros rosc " +
  "rosuvastatin rota rotate rotated rotating rotem roughly round routes routinely rows rsb rubber rue runoff " +
  "ruptures ruq russian rvad rvef rvh rvr rx ryanodex s/p sadi safely safer safest safety said salbutamol saliva " +
  "salpingo salt salts salvaged sample sap sapb saph sapien sarcoidosis sarcoplasmic sartorius saturday " +
  "sauve-kapandji savaysa save saved saw say says sbo sbt sca scalar scale scalene scan scanned scanning scans " +
  "scapular scarred scars scavenging scb sccm scd scds scenario scene schedule scheduled schedules schema " +
  "schizophrenia schlatter sci sciatica scissors sclc sclera sclerosis sclerotherapy scoli scop scopes " +
  "scopolamine screening script scrotum scrub sdh sds sealant sealed seals search seated sebaceous sec seconds " +
  "secreting sectional securely securing security sedate sedates sedatives sedline seldom select selected " +
  "selectively selectivity self semaglutide semi semimembranosus seminal semiprone semisitting semitendinosus " +
  "send sengstaken senning sensing sensory sent sep separate separately separates seprafilm sept september septo " +
  "sequestered sequesters serial serially series serious seroma seroquel serosa serotonergic serotonin serratus " +
  "sertraline serum serve server service sessions set setid sets setting settings settled settles seven severely " +
  "severity sevo sewn sex sga sgb shadows shallow shaped sharp sharply she sheehan sheepskin sheet shelled " +
  "shellfish shield shields shivering shockable shocks shorten shortens shorter shot shots shoulders show showed " +
  "showing shown shrinks shunting shx siadh sialo sialolith sibutramine sickle sickness sicu sided sides sidewall " +
  "sifi sight signal signals signed significant significantly silastic sildenafil silence sim similar similarly " +
  "simpler simplest simplified simvastatin since sinemet sink sinuses sinusitis sip sirs sit six sixth sjogren " +
  "sjogrens skeletal skeletally skilled skills skipping sle sleepiness slice slid slide slips slnbx slowing slows " +
  "slt slush sma smallest smith-petersen smoked smoker smokers smokes smoking smoother smoothly smv snake snared " +
  "snares sniffing snores snuffbox soaked sob social socket soda soft solid solids solitary soluble solumedrol " +
  "solutions somatic someone something sooner sorbitol sort sound source sources south soy sp spacer spaces " +
  "spacing span spanish spans spare spared spares spastic spatial spe speaking specialist specificity specified " +
  "specimen spect spectrum speculum speed speeds spells sph sphenoid spherocytosis spigelian spinae spindle " +
  "spines spinous spiral spirometry spironolactone splanchnic spleens splen splenomegaly splints splitting spoil " +
  "spoiling spoils spondy spondylolisthesis spondylosis sponge sponges spontaneously sports spread spreading " +
  "spreads sprotte spurs spyglass squamous squeeze srna ssi sss stability stabilize stabilized stabilizer " +
  "stabilizes stained stairs stalk stand standing stands stapes staph staple stapler staplers started starts " +
  "stasis state stated statement states statin status staying steady stelara stellate stem stemi stenoses " +
  "stenotic steri steroidal stevens-johnson stg stick stiffness stimulants stimuli stimulus stirrup stirrups " +
  "stock stockings stokes stomachs stool stopcock stopcocks stoppa stopped stopping stops storage stored storm " +
  "str straight straightened strained strangulated strapped straps strassman strattice street strength strep " +
  "stressed stretch stretching strictly strictures string strings stripped strips strokes stronger strongly " +
  "structural structure structured structures strut stuck student students studer studied studies stuffiness " +
  "stump style stylet stylets styletted subacute subanesthetic subarachnoid subclinical subcostal subcutaneously " +
  "subendocardial subfascial subgaleal subglottic subglottis subgluteal sublabial sublimaze sublingual " +
  "sublingually submit submitted submucosal suboxone subperiosteal subq subsartorial subscapularis substantial " +
  "substernal substitute subtitle succ succeeds succs suctioned sud sufent sufenta sufentanil suffice suffices " +
  "sugam suggest suggestions suitability suitable suited suites sulbactam sulfa sulfamethoxazole sulfate sulfur " +
  "sum summaries summarized summary sun sunday sup super superolateral superomedial supp supplement supplemental " +
  "supplemented supplements supplied supply supported supportive supports suppresses suppurative suprachoroidal " +
  "supracristal supraglottic suprahepatic suprainguinal suprane supraomohyoid supraorbital suprarenal " +
  "suprascapular supraspinous supratentorial supraventricular surface surfaces surfactant surg surgeries surgicel " +
  "surround surrounds survive survivors susceptibility susceptible suspended sustained suxamethonium svg swallow " +
  "swallowing swan-ganz swans swapped swathe sweating swells switched switching swollen sx sympathomimetic " +
  "sympathomimetics symphysis symptom symptomatic syncope syndesmosis synephrine synergistic synergy synovium " +
  "synthes synthesis synthetase synthetic synthroid syringe syringes system systematic systemically systems " +
  "systolic sz tab tables tablet tablets tabulates tace tachyarrhythmias tachycardic tachyphylaxis tachypnea " +
  "tacrolimus tag tagged tags tail tailor tailored takayasu take takes taking takotsubo talar talk talking " +
  "talonavicular tamoxifen tamsulosin tandemheart tank taper tapering taping targeted targeting tarsus task " +
  "taxane taxanes tba tbd tbil tca tcd tci teaching tearing tech technetium technician technique technologist " +
  "techs tedious teds teen teenagers teens teg tegaderm telemetry telephone telescopes temp temperatures " +
  "temporoparietal tenaculum tenckhoff tend tenecteplase tenex tens tenth teres term terminal tesio testes " +
  "testicle tests tetanic tetany tetraplegic text textbook textbooks texts tfesi thallium thc theirs thenar " +
  "theophylline there therefore thermistor thermistors thermotherapy thick thighs thin things think thiopental " +
  "thiosulfate thirds this thoracodorsal thoracoscopically thorax thorough thoroughly those thought threat " +
  "threatens threats threefold thresholds thrive thrombin thrombocytosis thromboembolic thrombolytics thrombose " +
  "thu thur thurs thursday thymic thymoglobulin thyro thyromental thyrotoxicosis tia tias tib tiba ticagrelor " +
  "ticu tidal tie ties tightened tightly tilt tilted tilting timed timer timing timolol tingling tinnitus tipped " +
  "tipss tirofiban tirzepatide tisseel tissues title titrate titrates titrating tjr tlc tmr tna tnm tobacco toco " +
  "tocolytics today toenail together tolerant tolerates tom tommy tomorrow tong tongs tonight tonsillect " +
  "tonsillitis tonsils took tool tools topamax topiramate toprol toradol torn torrential torsade torsades torso " +
  "torus tos totals touch touching tourette tourettes tourniquets towels tower toxic toxicities toxicity " +
  "toxicology toxicosis toxo tp tpa trace traced tracheo tracheomalacia tracheost traches tracing tracking tracts " +
  "traditional tragus train trained training tramadol trandate transaminases transconjunctival transcranial " +
  "transcript transcutaneous transderm transdermal transduce transducer transducers transected transesophageal " +
  "transferred transform transfuse transfusions transgluteal transhepatic transient transiently translator " +
  "transmuscular transpleural transposed transrectal transsphincteric transvascular transversalis transverse " +
  "transversus trapezius trapped trastuzumab travel tray trazodone treacher treacher-collins treating tree tremor " +
  "trend trends trephine trials triamcinolone triangle triceps tricyclic tricyclics triggered triggering triggers " +
  "trim trimalleolar trimmed trims trisomy trocar trocars trochanter trop trophoblast troponin trops trough " +
  "trulicity truly trunks try trying tryptase tsh tte ttn ttp tuberosity tuberous tubing tucking tue tues tuesday " +
  "tuffier tums tunneling tunnelled tuohy turbinates turgor turners turns tva tvh twitching tx tylenol tympanic " +
  "tympanomastoidectomy typical typically ua ubi uc udt ueg ugib uka ulcers ulnaris ultane ultiva ultrarapid " +
  "ultrasonic ultrasonographer umbilicus umbo unable unaffected unanswered unasyn unavailable unavoidable " +
  "uncatheterized uncertain unchanged unclamped unclear uncomfortable uncomplicated uncontrolled uncooperative " +
  "uncorrectable uncorrected uncrossmatched uncuffed uncut undelivered underbody underestimates undergo " +
  "undergoing underlying underside underwent undiagnosed undid undiluted undisturbed undone uneventful unexpected " +
  "unexplained unfractionated unheated uniform uninjured unintended union unit univent universal unless unmask " +
  "unmonitored unnecessary unneeded unobstructed unpacking unplanned unpredictable unproven unreliable " +
  "unrestricted unseat unseen unsuited unsure unusual unwell update updates upp upright upset uptake upward " +
  "uremic urgency urgently uro urologist urosepsis urticaria usa useful users uses using uti utis uvula " +
  "uvulopalatopharyngoplasty vacuum vag vaginally vagolytic valgus validated valium valproate valsartan value " +
  "values valved valvular vanco vancomycin vape vapes vaping vapor vaporizer vaporizers vapotherm var variable " +
  "variant variants varies various varix vary vasc vascath vascularity vasculitis vaso vasodilatory vasomotor " +
  "vasoplegia vasopressor vasospastic vasostrict vasovagal vastus vecuronium vehicle velocity vena venlafaxine " +
  "venogram ventilates ventilating ventilator ventolin ventricularized vents veptr verapamil verbal veress " +
  "verified verify versed vertebra vertebrae vertebrobasilar vertiflex vertigo vesicles veteran vfib vhl via " +
  "viabahn viable viagra vial vials vicodin vicryl victims victoza vietnamese view views vigileo vigorous " +
  "vigorously vinblastine vincristine viral viscera visceral viscoelastic viscosity viscous vital vitals vitrec " +
  "vitreoretinopathy vitreous vivitrol voice void voiding volvulus vomit vomiting vsg vtach vwd vwf wait waits " +
  "walk walked walks walkthrough walled wand want ward warfarin warmer warmers warn warnings warns warranted " +
  "warrants was wash washing washings wasting watches watchman water watery wave waveform waves wax way wbat wbc " +
  "we weaken weaker wean wear wearing wears weaver-dunn web webril wed wedges wednesday week weekend weekly " +
  "wegener wegeners wegovy weigh weighed weights weil wellbutrin went were west what whatever wheal wheel " +
  "wheelchair wheeze wheezing whenever whichever whitacre white whom why widely widened wider wiedemann " +
  "willebrand winged winograd wired wires wish withdrawal withdrawing withdrawn witness wk wks wnl woken wolff " +
  "womac woman word wording words worked worksheet worse worsen worsened worsening worth wounds wpw wrap wrapped " +
  "wraps wrinkles wrists written xanax xanthoma xarelto xeno xeroform xi xlap xray yacoub yankauer yes yesterday " +
  "yo yohimbine your yr yrs ytd zemuron zenkers zepbound zero zeroed zeroform zofran zoloft zolpidem zoster zosyn " +
  "zygomatic " +
  // S-455: short forms of a schedule and a history.
  "rpt sched emerg elec urg recur incarc obstr exc inj manip repl rect vented demented amputee snakebite " +
  // Words with an accent that are no name.
  "protégé café café-au-lait résumé jalapeño piñata cesárea césarienne résection colonoscopía";

/** Operations, devices and positions named after a person (a rare surname) or a brand, that no setup lists. A common
 * surname among them ("Austin Moore", "Wilson frame") is known only as a phrase, in laterNames.ts PHRASES. */
const EPONYMS =
  "shirodkar andexxa nplate kefzol cleocin zyvox aggrastat giapreza biorphen byfavo anjeso caldolor dsuvia naropin zynrelef " +
  "xaracoll scopinaro kerrison finochietto metzenbaum steinmann heaney gigli castroviejo farabeuf hohmann " +
  "heimlich kehr lapides martius mcindoe zadik zancolli moberg boutonniere marsupial javid smead leriche brunner " +
  "sturmdorf rovsing hoffa coonrad morrey chrisman snook dieulafoy doderlein camey doyen parkland singapore " +
  "galveston manchester molteno brunelli souter hagar rickham reidel denker skene lloyd-davies " +
  "blalock-taussig-thomas adson aintree ambu amplatzer amyand angelchik angiojet auchincloss ayre baha bardach " +
  "birmingham bivona blalock bonfils bookwalter bracka bricker brockenbrough buie bunnell cabrol carlens " +
  "carpentier cavitron charnley cherney chevassu cloward cockett combitube convergent cotrel couinaud crafoord " +
  "dalens damus dautrey dedo denali dormia drapanas ebbehoj elmslie endurant eschmann excluder exeter faden " +
  "falope fasanella fastrach filshie fothergill frova gelpi ghorab gracz grayhack groshong guglielmi halban hana " +
  "hanlon hardinge heineke hepp hofmeister hulka hunsaker hustead insall ivanissevich jaboulay judet kapandji " +
  "karapandzic kausch kidner kielland kiwi kleinert kleinsasser klisic koerner kroener krukenberg kugel " +
  "kulenkampff kuntscher labat ladach lanz leadbetter lejour letournel littre lotheissen ludloff magerl mahurkar " +
  "mainz mallinckrodt maquet masquelet maylard mcburney mccash mcgoon meigs merci merendino merici messerklinger " +
  "mikulicz millin misgav monaldi montsouris mosaic nadbath neer nikaidoh obwegeser okabayashi olshausen omni " +
  "onyx outerbridge ovassapian palmaz papineau patey pauwels pavlik pencan pentax penumbra pereyra perimount " +
  "pezzer pirogoff pitanguy piver politano polya provox quackels quincke ranger rashkind rehbein remplissage " +
  "reverdin ripstein robertshaw russe santulli sauve scarf schauta scheuermann shikani shiley sinai slocum " +
  "solitaire sonata sonosite spetzler stacke stansel storz strata thal thoratec tillaux torkildsen trevo truview " +
  "upsher ureterosigmoid urschel veau venturi vineberg vulpius wallstent warshaw waterston weitlaner wiltse " +
  "winkelmann wurm zenith zickel aboulker acurate antia apofix artegraft asopa blumgart bondy boytchev braasch " +
  "buch burow caspar cattell chauffeur colonna cormatrix cottle cutait dalpont dargent davydov delorme desarda " +
  "distaflo dragstedt dubousset dufourmentel duplay eloesser epker estlander ferree fomon fulkerson gamekeeper " +
  "gluck goldthwait goretex gorlin gregoir grynfeltt guiraudon gynemesh haglund hayman heermann hegar hemashield " +
  "hemoshield hemosplit hueter hummelsheim hunsuck hybinette imhauser isshiki janfaza jobe juvara kashima " +
  "kernahan kienbock kommerell koyanagi krupin kuhnt latzko leksell lembert lempert linscheid loygue lubinus " +
  "maffucci magpi makuuchi manougian matev mauriceau maydl mcroberts meyerding moschcowitz mustarde nirschl " +
  "novitsky ollier ombredanne ozaki parietex perfix permacol peutz pfannenstiel physiomesh powerport powerwand " +
  "preiser procol propaten putti rastan rethi rintala sarfeh schanz schiotz schuknecht seldinger servat shilla " +
  "silfverskiold smartport staheli stamey stener strassmann struthers sturge supera surgimend symbotex " +
  "szymanowski tanzer tennison tenzel tessier trabectome trauner trenaunay trillat ultrapro vaxcel vecchietti " +
  "ventralex ventralight vepex volkmann wartenberg wassmund whitnall wullstein wunderer xcela xenon yasui " +
  "zavanelli zielke zilver kienböck ménière sjögren broström " +
  "behçet legg-calvé-perthes legg-calve-perthes möbius waldenström schönlein hürthle sézary müllerian naïve";

/** Added after the review of S-338: the ordinary words and short forms of operations, body parts and diseases that no
 * page of Gas uses often ("bronch", "takeback", "cubital", "pullthrough"). */
const PROCEDURES =
  "abdomino abdominopelvic abdominus abductors aberrant ablate ablative abortus abraded abruptio abscessed " +
  "abthera acalculous acell achillon achondroplastic acinar acne acrochordon acromial acromioclavicular acromion " +
  "activa activl adenomatous adenotonsillar adipofascial adiposity adnexa adoptive aerodigestive aftercare " +
  "agenesis alar alcapa allogenic allografting alloplast alterra amalgam amebic ameloblastic amelogenesis ampulla " +
  "amputated ams amyloid amyloidotic anaplastic anastomose anconeus aneurysmal anginal angiograms angiographic " +
  "angiovac angled ankyloglossia ankylosed ankylosing annuloaortic anocutaneous anophthalmic anorectum anorexic " +
  "anoxic antebrachial antenatal antepartum anterocolic anthrax antiprotrusio antral aorto aortobiiliac " +
  "aortocoronary aortoenteric aortofemoral aortomesenteric aortorenal aortouniiliac apc aphakia apheresis apifix " +
  "apligraf aponeurotic apoplexy appendiceal appendices aquabeam aquamantys aqueductal arachnoidal arcuate " +
  "areolar arrhythmogenic arteriogenic arteriograms arteriole arterioportal arthroscopies aryepiglottic ascitic " +
  "asherman aspire astigmatism ataxia atelectatic atherosclerotic atonia atonic atretic atriclip attesta attic " +
  "atv augment augments augs auricle autografting autotransplant aveir avrt avulsed ax axbifem axfemoral axonics " +
  "azotemic azygos babies balloonable barostim barricaid basilic basivertebral batteries bcc bcg bead beads bevar " +
  "bezoar bezoars biatrial bicolumnar bicondylar bicornuate bicuspid bicuspids bicycle bifem bifemoral bifid " +
  "bifurcated biiliac bilobed biloma bilomas bimal bimall biobrane biomonitor bioprosthesis bioprosthetic " +
  "biopsied biphasic biplane biprofunda birthmark bite bites biv bivad bivads bivalve biventricle bivicd " +
  "bladderneck bland blast bleph blepharospasm blephs bloodborne bodylift boil boils bougienage bowleg bowlegs " +
  "boxer boxers brachioaxillary brachiobasilic brachy brachycephaly brachydactyly brachymetatarsia bridle " +
  "bringback bringbacks bronch bronchomalacia browlift bruise btm bulkamid bullet bullets buphthalmos buttressing " +
  "bypassed cachexia cadaver cadaveric calcaneal calcific calculi calculus callus calvarium calyces camptodactyly " +
  "candida candidal candy canines canker canthal canthus capitate capitellar capitellum capsulolabral caput " +
  "carbuncle carbuncles carcinoid cardioband cardiothoracic cardioverted cardioverter carillon carious " +
  "carotidsubclavian caruncle caseous catheterized caths cauterize cauterized cauterizing cavernosal cavitary " +
  "cavus cecal cephalocele cerebellum cerebrum cerumen cevar chalazia chalazion chancre charite chemo chemoport " +
  "chests chevar chiasm chiasmal chloro cholangio cholecystocutaneous cholelith cholestatic cholesterol chondral " +
  "chondroid chordal chorionic chyle chylous cicatricial cicatrix cilia cingulate circumareolar circumcised " +
  "clarivein clavicular claw clawtoe clawtoes cleaning cleanout clinodactyly clitoral clival clivus clostridial " +
  "clubfeet cmcj coarct coarcted cobalt coccygeal coccygeus coccygodynia coded coding coflexion coins colic " +
  "coloanal colocutaneous colonic colorectum colovaginal columella columellar comatose commissural commissure " +
  "compartmental conductive condylomata cones confluent conjoined conjunctivochalasis constipated constrained " +
  "constricting convexity cor coracoacromial coracoclavicular corn corneoscleral corns corporal corrective " +
  "costochondral coxa craniocaudal craniopagus cribriform crossed crossfinger crossleg crown crtd crtp crus " +
  "cryoablate cryobiopsies cryobiopsy cryoprobe cryos cryosurgery cryptorchid csfleak csxn cubital cuboid " +
  "cuneiforms curated curetted curettements curetting curettings curretage curvature cushingoid cuspid cuspids " +
  "cutter cvvhd cyberknife cycloplegic cystoid cystometrogram cystoperitoneal cystourethrogram dacryocele dccv " +
  "deafness debranch debranching debridements debulked decannulate decannulations decay decel decelerations " +
  "decellularized decels decorticate decub decubiti decubs deformed degloved degloving dehisced dentoalveolar " +
  "denture denuded denuding depigmented derm dermatochalasis dermatome dermoids derotate derotational descended " +
  "descent desmoid desmoplastic detether detethering detrusor dexa dialyze diaphyseal diastasis diff dilatations " +
  "dip dipj disartic discogenic discoid disk disks dislocated dissecans disseminated distichiasis dog drainless " +
  "driveline droopy dropfoot drowning duplex duplicated duplications dynesys dysarthria dyskinesia dysmenorrhea " +
  "dysphonia dysplastic dystocia dystonic earring earrings echinococcal echocardiogram echocardiograms echos " +
  "ectasia ectropium eczema elephant elephantiasis elongated embolic embryonic emphysematous empyematous enbloc " +
  "encapsulated encopresis endaural endoanchors endocardium endocervical endodontic endodontics endometrioid " +
  "endomucosal endoprosthesis endoprosthetic endothelial endovenous enema enophthalmic enophthalmos enseal " +
  "enteral enteroscopies entrapped enucleated enuresis eosinophilic ependymal epiaortic epiblepharon epicanthal " +
  "epicel epicondylar epicondyles epidermal epididymal epididymis epididymo epiglottic epiphyseal epiploic " +
  "epiretinal episcleral epistaxes epithelial epithelioid epulis eroded erosions erosive erythema eschars esd " +
  "esophagopleural esophagoscopies esthetic ethmoidal ethmoids eustachian evars evera everted eviscerated evla " +
  "evlt evoque examinations exfix exodontia exophthalmos exophytic expansile explanted ext exterior externus " +
  "extracapsular extramedullary extraoral extrapleural exts exudate eyeball eyebrow eyelash facet facets falcine " +
  "falcotentorial fallopian falx fasciocutaneous fatty fecalith felon femoroacetabular femorodistal femorofemoral " +
  "femoroperoneal femoropopliteal femorotibial femtib fetuses fevar fibroepithelial fibrothorax fibrotic fiducial " +
  "fiducials filiform fillings fimbriated fingernail fingertip fingertips firefly fireworks fish fishbone " +
  "fishhook fishhooks fissured fissures fistulagram fistulagrams fistulograms fistulous flapless flapped flatfeet " +
  "flatfoot flexural floppy fluorescence flx fontanelle foraminal foraminotomies forefoot forequarter fovea " +
  "foveal freiberg frenum frontotemporal frostbite fungating fungus furuncle galea gallstone gangrenous " +
  "gastrocnemius gastrocolic gastrocutaneous gastrojejunal gastroscopies gastrostomies gavage gemcitabine " +
  "genchange genitourinary gent genu gestations gingiva gingival glans glenns glenohumeral glial glioma gliomas " +
  "globes glossopalatal glossopharyngeal glue glute gluten gonad gonadal gonads gouty grafix granulations grommet " +
  "grommets gunshots gynae gynecomastia hairy hamate hammer heartware heberden hellp hematocele hematocolpos " +
  "hematometra hematosalpinx hemifontan hemipelvis hemiplegic hemiprosthesis hemis hemisphere hemithyroid " +
  "hemithyroids hemitransfixion hemobilia hemophiliac hemophilic hemopneumothorax hemothoraces hepatocellular " +
  "hermaphrodite herniating herniation herniations herpes herpetic heterotopia hillsachs hinge hinged hipec " +
  "hippocampal holep hooked hordeolum horse hyaline hydatid hydrancephaly hydroureter hydrus hymen hymenal " +
  "hyperinsulinism hyperparathyroid hyperplastic hyperthyroid hypertropia hyphema hypoglossus hypopharyngeal " +
  "hypothenar hypotony hysterosalpingogram icg ich icteric igap ileoanal ileocecal ileocolic ileocolonic " +
  "ileorectal ilioprofunda iliorenal iliotibial ilium iluvien immature impaled impalement impalpable impellas " +
  "impinging implantable implanting incidental incisor incisors incompetent incontinent increta incudostapedial " +
  "incus indiana infantile infinity infraclav infrapopliteal infraspinatus infratentorial infusaport ingrown " +
  "inmate insect instill insula insular intellis intercondylar interhemispheric internalbrace interpositional " +
  "interprosthetic intestinalis intestine intoeing intraaortic intracavernosal intracavitary intracept " +
  "intracorporeal intractable intralobar intramural intraneural intrepid introitus intussuscepted intussusceptum " +
  "invading inversa involucrum ioc iols ion irreducible ischemia ischiorectal ischium isograft isthmic itind iui " +
  "ivh jugulodigastric juxtarenal kaposi kaposiform keloidal keloids keratinous keratoconus keratocyst " +
  "keratoprosthesis kerecis ketofol keystone kneecap knives knuckle knuckles kwire kwires kypho labia labium " +
  "labrum labyrinth labyrinthine lac lacs lactiferous lambdoidal laparotomies laryngocele laryngopyocele lash lat " +
  "lateralis lawnmower laxity leadless leaflets leaky leech leeches leiomyomata lengthener leukapheresis " +
  "leukoplakia levo lichen ligamentous limbal liner liners lingular linq linx lipiodol lipo lipodystrophy " +
  "lipofilling lipoid lipomatous litho lithos livers lobes lobular lobule loculated loosening lordo lordotic " +
  "lumbopelvic lumboperitoneal luminal lump lumps lumpy lunate lunotriquetral luteal luteum luxturna lvps " +
  "lymphangiectasia lymphangiogram lymphaticovenular lymphedema lymphedematous lymphoid lymphovenous macrodactyly " +
  "macroplastique macrosomic macular magnetically magnets magseed malar maldescended malformed malignancies " +
  "mallet malleus malpositioned malrotated mandibularis mangling manta marsupialize mastoids mastopexies " +
  "matriderm meat meatal medulla medullary megaprosthesis megarectum melanocytic melanotic meningeal menisci " +
  "menopausal merkel mesenchymal meshed meshes mesocolic mesorectal metacarpus metatarsals metatarsophalangeal " +
  "micro microfracture micropenis micropulse microtese midbrain midcarpal mirizzi miscarriage mitek mobi mobic " +
  "molluscum monofilament motility msap mucinous mucocele mucoepidermoid mucoid mucous multifocal multip " +
  "multiparous multiport multivisceral mycotic myelo myelomalacia myofascial myomatous myopathic myotomies " +
  "myotonic myxoid myxoma myxomas nailbed nailings nanostim nasalis nasociliary nasojejunal nasolabial nasoseptal " +
  "nasty natal navicular navigational navitor nc neochord neochords neoplasm neoplasms neoplastic neourethra " +
  "neovagina nephrolith nephrostogram nephrostomies nephroureteral net neuroendocrine neuropathic neutropenia " +
  "neutropenic nevi nevro nipples nocturnal nodular nonagenarian noncooperative nonhealing nonossifying nonviable " +
  "nosebleed nosebleeds novalung novosorb nuclear nullip obliterans obliterative occluder occlusal octogenarian " +
  "oculoplastic oculoplastics odont olfactory oligo omaya oncoplastic ooze opacity operable operculum opponens " +
  "optilume optune orbera orbitofrontal orbitomaxillary orbitozygomatic orchi oroantral orocutaneous orthotics " +
  "osseointegrated osseous ossicle ossicles ossified ossifying osteal osteocutaneous osteodystrophy osteophyte " +
  "osteophytes osteos ostomies otolith otologic otologist otoplastic ototoxic ovarii overriding oviduct oviducts " +
  "ozurdex palatine palatinus pallidal pampiniform pancreatobiliary pancytopenia panhypopituitarism panniculus " +
  "pantalar papillae papillary papillomatous papule paracolic parafalcine paranasal pararenal parasitic paratubal " +
  "parenchymal parieto parietooccipital paronychia partum patellofemoral pathological pc peanut peanuts pectineus " +
  "peel pellet pellets penetrations penoscrotal percept perclose percreta perf perforasome periarticular " +
  "pericolic perihilar perinephric periodontal perisylvian peritrochanteric periungual permacaths pertrochanteric " +
  "pertussis pesa pessary petct petroclival petrosal petrous pevar phacotrab phalanges phallus pharmacologic " +
  "pharyngoesophageal phenol pheos pheresis phlegmon photopheresis phototherapy phyllodes pica piccs piezo pig " +
  "pigtail pigtails pincer pinched pineal pinguecula pinna pinnings pipac pisiform pit planovalgus plantaris " +
  "plaques plasmapheresis plated pleomorphic pleuroperitoneal plexiform plugged plugs pnet pneumopericardium " +
  "pneumothoraces podiatry poisoned poly polydactylies polymastia polypoid polytraumatized pons pontine popcorn " +
  "popdistal popliteus poptib porcelain portico portogram portwine postcentral postcricoid postmenopausal " +
  "postnatal postoperatively postphlebitic pouches pouchogram pprom precentral preemie preemies premalignant " +
  "premie premies premolar premolars prenatal prepatellar prepectoral prepubertal prepuce preputial prepyloric " +
  "priapism primatrix priming prisoner procidentia prodisc prognathic prognathism prolapsing propeller prophy " +
  "prostatism prosthetics protean protekduo protruding protrusio protuberance proud proximaloc pseudoaneurysms " +
  "pseudotumor pterygia pterygoid pterygomaxillary ptl ptotic pubertal pulley pullthrough pullthru pulp pulseless " +
  "punctal punctum pupillary pustule pylorospasm pyocele pyoderma pyogenic pyometra pyosalpinx pyothorax " +
  "pyramidalis pyriform quadbleph quadriparesis quadruple quadruplet quadruplets quads quintuplets radar radiated " +
  "radicle radioactive radiocarpal radiocephalic radioiodine radium rathke rathkes recalcitrant recannulate " +
  "recast recell recess reclose reclosure recon recons rectovaginal recurring recurvatum redebride reducible " +
  "reduct redundancy reexplore regraft regrafting reinke rejected relocated relook relooks reop repack resite " +
  "restent resuture retinoschisis retractile retro retroauricular retrocecal retrognathia retrorectal retroverted " +
  "revasc revise revising rewash rewire rewiring rgp rhegmatogenous rhinophyma rhizotomies ribbing rickets " +
  "robotically rodded rodding rollover rotaflow rotational rpg rug sacralis sacropelvic salpinx sameday " +
  "saphenofemoral sarcomatoid savi scald scalded scalping scaphocephaly scapularis scc scia scimitar scip " +
  "scissoring sclero sclerosing sclerotic scoliotic scooter scorpion scraping scrofula sealants seborrheic sectio " +
  "seeds semiconstrained semilunar semirigid sensorineural sentimag senza septate septations septostomies " +
  "sequestrum seromas serosal serous sesamoid sesamoids shark shattered shattering shave shingles shins shocked " +
  "shotgun shrapnel sialogram sicd sickler sigmoidoscopies singed ski skier skiers skinless snapped snapping " +
  "sockets soleus spaceoar spacers spasmodic spermatocele sphenoethmoidal sphenoidal spider spinocerebellar spitz " +
  "splayfoot splinter splinters spondylitic spots sprain spring-assisted springs squint stabbed stabbing stain " +
  "stapedial stenosing stentgraft stentgrafts stereo stereotaxis sterilized sterno sternoclav sternomastoid " +
  "sternotomies stillbirth stillborn stitches stomal stomas straightening strangulating stravix stretta stromal " +
  "stryker stumps styloid subapical subduroperitoneal subepithelial subluxed subluxing subpectoral subscap " +
  "subtenon subtroch subungual subvalvular suf superficialis superinfected supernumeraries supernumerary " +
  "suppurativa supra supracerebellar supraclav suprasellar supraspinatus suprasternal suprathel supravalvular " +
  "surrogate suspensory swab swan-neck swivelock sylvian symphyseal syndactylism syndactylized syndromal " +
  "synechiae syphilitic syringopleural syringosubarachnoid syrinx tablesaw tachyarrhythmia tailors takeback " +
  "takebacks talc talipes tampon tamponading taps tare tarlov tarsi tarsometatarsal tattoo tattooing tectal " +
  "tectum teecv tees telangiectasia temporalis tendinous tendyne tennis tenosynovial tenotomies tensor tentorial " +
  "tentorium tese testicles tether tethering tevars thalamic thalamus thalassemic thas theraspheres thickened " +
  "thoraco thoracopagus thoracoscopies thoracotomies thrombotic thulep thulium thumbs thymus thyrotoxic tibialis " +
  "tibiotalocalcaneal tick tightness tightrope tkas tmt tmtj toenails toes tolerating tophaceous tophi tophus " +
  "torsed torted toy toys trab trabs tracheocutaneous tracheoinnominate trans transaxillary transcaval " +
  "transfixion transforaminal transitional translocated transmastoid transmaxillary transmural transperineal " +
  "transplacental transplanted transradial transscleral transumbilical trapeziometacarpal trapezium traumatized " +
  "tremors triatriatum trichiasis trichilemmal triclip trigonal trigonocephaly trilobed trimal trimall triplets " +
  "triquetrum triradiate triseg trochlear trunk tubals tuberculous tuboovarian tubularized tubulovillous tug " +
  "tumoral tumorous tumour turndown turnover twin twins twisted twisting ulcerated ulcerations uncal uncemented " +
  "uncus unerupted ungual unhealed uni unicondylar unicornuate unicoronal unifocalize unintubated unlinked unpack " +
  "unplugging unresponsive unroofing untethering upgrade upgrades urachal urachus ureteric ureterovaginal " +
  "urethrogram urethrovaginal urodynamics urogram urogynecologic urogynecology urological urolume urothelial " +
  "uteri uveal vaginismus valgum valvulotome vanc vancouver varicosities varicosity varied varithena vasa vasal " +
  "vav vbt vcug vec venaseal venoarterial venograms ventriculogallbladder ventriculogram ventriculopleural " +
  "ventriculostomies vercise verruca verrucae verrucous vertiginous vertos vesical vesicle vestibule villous " +
  "vipoma vitiligo vitrector vitreoretinal volvuli volvulized vomer vram vulgaris vulval wandering wart warts " +
  "warty watershed wattson wavewriter webbing webs whitlow wick wicks wine winging wounding wry wryneck " +
  "xanthelasma xanthogranulomatous xen xenogeneic xenograft xenografting xenografts xiphisternum xlt xstop " +
  "yttrium zio zmc zygomaticomaxillary hdwr hware suprascap intuss esoph myring ectop";

/** One sweep of the operating-room short forms, devices and list words that no list above held (22 Dec 2026), so that
 * tests/names-after-age.test.ts can place more than a thousand procedures beside a name. */
const SHORT_FORMS =
  "abandoned abf aborted accf acj aclr ahi alcl alpps alps altis amp amz aobifem aoi ap apll armd asdh aspc aspira " +
  "assigned atfl atl atr avulse awt axios axlnd bagatelle bbfa bbl bbr bcs bctr berne bhr bih bihr blowout bmac " +
  "bmat bmbx bmtt bonebridge breakfast brother brto brugada bs bssro bta btha btka btl bto bts buttonhole bvt cabgs " +
  "calc canceled cancelled capsulotomies cas cbde cbe ccf cdr ceas ceiol cfa chemoembo cholesteat ci ciws cjr ckc " +
  "cle cmf cmn cnb coffee conference counseled counselled cp cppd cpt crc crich crico crif crnf crosslinking crs " +
  "ctd ctev ctg ctrs curative cvn cvr cwd cwu cyclocryo dair dais dalk dalks daughter dbd dbe dbx dce dcs ddkt ddlt " +
  "decomp decort decorts degen desc dfsp dhc dinner discect dks dlb dmeks dorsiflexion dpcr dpl dre drf drg dril ds " +
  "dsa dsaeks dse dsek dses dviu dvr ebp eccrine ecirs ecmos ectatic ecto educated eea egj ekos elev embo embos " +
  "endart endobag endocuff endolaser endolift endovasc enuc eptfe ercps erm escharotomies esg esin eswt etep evac " +
  "evd eversense evl evt exlaps expl explor exteriorize fai farapulse fasc fasciec fdl fds fet fff ffmt fhl fib " +
  "flowtriever fmr fnac fongs fts ftsg fundo fundop fuse fxr galeal gamekeepers gct gdc gdd gen genio geniop gerdy " +
  "gj glabellar gliadel gpi granddaughter grandson gsv gtube guidewires gynecomast haglunds halluces harness " +
  "heartport hemat hemicolec hemicrani hemigloss hemihyst hemilami hemilams hemimax hemithy hems hepat heps hernio " +
  "hero hidrad hipecs hj hmr hnp hns hpb husband iabps icbg icbgs icl ifuse ihr ileo iliofem ilnd ilr imhs imn imrt " +
  "inari inlay insitu interstims iort ipg ipgs ipom ipp isth ivl ivus jj jps jtube kickstand ktp ktx laa laao lagb " +
  "lah lamis lapn lar larp lasek lasik latiss lats lbka lcea lctr ldkt ldlt ldn ldp learned learning lecture leeps " +
  "leiden lhs lig lih lihr lipec lipos ll lll lncs loas lops lothrop lp lpcnl lpn lrcr lrkt lsg lsh ltcs ltha lthr " +
  "ltka ltkr ltma ltsa ltx lul lunch lurs lvads lvats maci mastecs masto mbb mcdk mcpj mdr mibc mibg microd migs " +
  "mips mitrofan mlb mle mmc mmf mmr monarch mp mpfl mpfls mpgn mrfus mrkh mrms mtpj mtpjs muas mv mvds myo myomec " +
  "myosure myringo nac nailplate nav navs nbca neosquamous neph nephew niece nld nldo noe nph nsm nuck nutcracker " +
  "oats obl olif ooph opcabs opll opu orchido orchis orringer orth osia oviductal pacd pacers pacs palliative panc " +
  "panendo pann paraes parath paro pcas pcdf pcf pciol pcis pclr pcnls pd pdlse pegs peh pelvi penect peps percs " +
  "performed periac periap pfc pfn pfna pga phacos phal phallo phf pht pill pilo pka pke plast plc plicae plnd pls " +
  "pltcs pnl podcast popl postaur postponed ppms ppvs prc presumed pretib prk proct procto prp pse psfs psif ptbd " +
  "ptbds ptc ptfe ptk pubo pubs pve pvis pyel pyloro radiocapitellar raka ralps ramps rapn rarc rarps rbka rcea " +
  "rcemr rcs rctr rcts rd received reco reconst recorder redux refx regenerate reint rep retrop revs rfas rfff " +
  "rhino rih rihr ripasa rives rkt rll rltcs rml rny roh rokitansky rounds rpcnl rplnd rpn rrcr rtc rtha rthr rtka " +
  "rtkr rtma rtsa rubberband rudi rul rurs rvats sacro salp salps sarco sb sbos sc scap scp sdr seeg seg segs " +
  "septop shockwave sils sister sln slnbs smg sml smr snd sns solo solt solyx spc spec sphinc spouse sron srp " +
  "stapedec star stereotact stim stims strab strabs strasberg supervised supraglotto swl symph syndact synov tachy " +
  "tahbso tals tars tatme tavrs tcars tcc tdr te teer tefs teno tenolyses tenosyn tenotomize testopel tfn tgdc thr " +
  "thurner thymec tibs tif tivad tl tlhs tlm tls tlso tme tmjs tmvr tots tplo trabec trabectomes trachs transect " +
  "transpubic transtib trellis treph tsf tsr tss ttc tto ttts ttvr tuip tups turb turbs tvr tvts tymp tymps uae ucl " +
  "ufe uhr ular umb umbil uphold uppps ureth urol urs usls uso uvulo vard vasec vatss vaults vbac vbg vepter vhr " +
  "vhs vps wafer wafers wife wle wles xgeva xr y90 zap zygo";

/** Words of a case that stand in the lists above as page words only. No anesthetic, block, monitor or line is here: they
 * name no second case beside a name ("62F Austin GETA, PENG"). */
const CASE_FORMS =
  "accreta acetabulum ac acoustic adenoids aicd alt amulet angio aortobifem apr arches augment avf avg baclofen bakri band bankart bartholin " +
  "bascom belsey bifrontal billroth bleb bmbx bosniak botox bpd brachytherapy bso bx bunion cardiomems ccam cdh chevron chiari choanal chopart circ " +
  "clagett clubfoot cmc coflex coil coils collis coloplast colpo component cone conduit composite cord coronoid cpam crani cranis cric " +
  "crpp cryo csection cyst cysto cystocele cystogastrostomy decompressive deflux dega dequervain dlt dx dmek dsaek ecv edh emr endologix " +
  "epistaxis esi essure eswl eua ex exfix exit expanders fem femfem fempop fenestrated fistulogram flexor furlow galeazzi " +
  "gamma ganglion ganz gastroc gastrojej globe greenlight grids guillotine hammertoe harvest hautmann heartmate hemi hepatico " +
  "hiatal hidradenitis hwr hyperbaric icp ileocecectomy imf impella inspire interstim ipom isthmus istent ivf karydakis " +
  "ladds lami lapidus lariat latissimus laryngeal lcl lefort leforte lhc lift ligamentotaxis limberg lipoma lis lisfranc loa ludwigs lvad " +
  "maisonneuve mako mandible marsup mastoid maze mcl mcvay meningioma meniscal micra microdisc microwave mitraclip " +
  "monteggia moyamoya mri mrm mua mustard myelomeningocele nd nec neuroblastoma neuropace novasure nuss ocx olecranon ommaya onlay " +
  "overstitch pacer pancoast paraesophageal parastomal parotid pcl pcn pda pectus pej permacath pet pfa pfo phaco picc pilon pilonidal " +
  "pipeline plafond pleurx plf polydactyly ponseti probing procurement ptx pubovaginal pulsed pvr pyelo ravitch rectocele " +
  "reimplant replant rezum rfa rhc rns robo root rotablator runoff rvad sacrococcygeal sacrospinous sadi salter sbo scfe " +
  "schatzker scoli sdh senning septo sgap siea sigmoid silo slac slap sleeve sparing spacer spica spigelian splenorenal splint spyglass " +
  "stapes stellate stereotactic strassman strip stsg studer subtalar sugiura svt swallow syme syndactyly tace tandemheart tapvc tapvr tar " +
  "tef tenckhoff tethered tga thoracoabdominal tib tibial tmj tof tolac tram transsphenoidal trigger truncus turbinates tvh tympano uka umbo ureteroscopic " +
  "vaso vepter vertebro volar vpi vsg watchman wedge weil wilms xrt x-lap y90 yacoub zygoma " +
  "hartmanns mini look boari knife cs corner wire wires iliac rods magec veptr occiput itb sta mca halo radical slide bars battery cpc oil " +
  "aug integra ascending arch tandem galen dandy janetta codman bernese reverse draf tubes mouth eps tos chamberlain ivor rib light filter transphenoidal";

/** S-709: how the patient is and what stands with it. No surname. */
const SIGNS =
  "oral nasal staghorn sized txp fiberoptic videolaryngoscope delirious hoarse messy parkinsonian tricky squeezable paretic ataxic apraxic lethargic somnolent underweight diaphoretic wheezy croupy runny " +
  "stridorous parous syncopal anosmic aneuploid toothless vaper vegan veneers piercing piercings tattoos braids wig contactlenses hearingaid " +
  "hearingaids shortstay daycase rheum midwife sleepy tearful bearded ticklish drowsy jittery itchy squirmy fussy clammy edentulous nonverbal amps " +
  "hispanic latino latina caucasian asian cachectic combative blind deaf mute obtunded wheelchair jaundiced icteric intoxicated homeless bedbound " +
  "bedridden nonambulatory ambulatory breastfeeding lactating tremulous anasarca narcolepsy narcoleptic cataplexy agitated confused demented " +
  "disoriented uncooperative cooperative frail afebrile hypoxic hypotensive tachycardic bradycardic septic cyanotic dyspneic orthopneic vegetarian " +
  "quadriplegic paraplegic hemiplegic aphonic dysarthric spastic hypotonic dystonic epileptic psychotic manic suicidal claustrophobic autistic " +
  "smoker nonsmoker drinker vaping snoring snores dentures denture pinky pinkie onpump offpump pump cards surgeons mallampati";
/** S-771, S-426: diseases and their short forms, and what residents write of the airway, the plan or the history in capitals. No surname. */
const DISEASES =
  "scleroderma sarcoid sarcoidosis lupus vitiligo eczema gout gouty rosacea shingles measles mumps rubella anthrax tetanus botulism malaria cholera " +
  "nim lems cidp aidp iddm niddm irdm lada pots mdro cre cdif cdiff cdi afb paf scid aiha anca uip nsip ipf ild icm nicm hocm hcm dcm arvc cli clti fap " +
  "mab sab nab aub dub oud aud sud acei arni arb arbs afoi mash masld nafld sda vip hfref hfpef pah cteph mctd sle ssc eds als pls smas " +
  "nmo adem gbs cjd psp msa tbi soci sci aki atn rta ain igan fsgs mpgn pkd adpkd esld hcc cca psc pbc aih hrs sbp gave ugib lgib ibd ibs uc " +
  "itp ttp hus apla aps pnh mds aml cml cll mgus poems vwd vwf fvl g6pd hbss hbsc scd acs svt avnrt avrt wpw lbbb rbbb pvcs pacs nsvt avb " +
  "sss lqts brugada icd ppm aicd crtd mvp vsd asd pfo pda hlhs dorv tapvr rsv croup bpd rop nec cdh cpam tef sids brue " +
  "cf pcd adhd odd ocd ptsd mdd gad bpad ftt nas oa dish djd ddd ankspond ctd erm pvr narco dysautonomia mastocytosis porphyria " +
  "hashimotos cushings addisons achalasia gastroparesis zenkers barretts hepatorenal hepatopulmonary methemoglobinemia mhs maoi maois ssri ssris snri snris " +
  "lvef lvh rvh rwma lvot ntg gtt gtts lde mde tci pcv vcv opa npa lmask dlt sglt rsi sbt ptc";
/** S-771, S-427: drugs by their brand or a short form, which the Library does not name. */
const DRUGS =
  "sevo remi roc sux succ vec des iso neo epi norepi vaso levo fent sufent alfent hydro ketafol compazine prochlorperazine bicitra " +
  "xarelto eliquis pradaxa savaysa coumadin plavix brilinta effient ozempic wegovy mounjaro zepbound trulicity victoza saxenda rybelsus byetta bydureon " +
  "jardiance farxiga invokana steglatro januvia janumet tradjenta onglyza metformin glucophage glipizide lantus levemir tresiba toujeo basaglar " +
  "humalog novolog humulin novolin nardil parnate marplan emsam azilect zelapar prozac zoloft paxil lexapro celexa cymbalta effexor pristiq wellbutrin " +
  "remeron trazodone abilify seroquel zyprexa risperdal geodon latuda vraylar clozaril lithium depakote lamictal keppra vimpat briviact topamax tegretol " +
  "trileptal dilantin zonegran onfi neurontin lyrica gralise suboxone subutex sublocade zubsolv vivitrol naltrexone revia butrans belbuca oxycontin " +
  "percocet norco vicodin nucynta ultram opana xanax ativan klonopin valium ambien lunesta adderall vyvanse ritalin concerta strattera provigil nuvigil " +
  "invanz merrem zosyn unasyn levaquin cipro flagyl bactrim keflex rocephin maxipime teflaro cubicin repatha praluent leqvio lipitor crestor zocor " +
  "pravachol zetia prolia xgeva evenity fosamax boniva reclast forteo dupixent xolair nucala fasenra tezspire cosentyx taltz stelara skyrizi tremfya " +
  "humira enbrel remicade cimzia simponi orencia actemra kevzara rinvoq xeljanz olumiant entyvio rituxan ocrevus tysabri kesimpta gilenya tecfidera " +
  "copaxone avonex rebif lupron zoladex firmagon creon zenpep pancreaze viagra cialis levitra revatio adcirca tracleer letairis opsumit uptravi remodulin " +
  "orenitram tyvaso flolan veletri inomax entresto lopressor toprol coreg tenormin bystolic norvasc cardizem procardia zestril prinivil lisinopril cozaar " +
  "diovan benicar micardis lasix bumex demadex aldactone inspra hydralazine clonidine multaq tikosyn betapace pacerone synthroid levothyroxine " +
  "methimazole tapazole propylthiouracil ptu prednisone medrol prograf cellcept rapamune imuran neoral symbicort advair breo trelegy spiriva anoro " +
  "ventolin proair xopenex pulmicort flovent singulair montelukast prilosec nexium protonix prevacid dexilant carafate zantac bentyl linzess xifaxan " +
  "epogen procrit aranesp neupogen neulasta venofer injectafer feraheme kcentra novoseven amicar cyklokapron soliris ultomiris hemlibra spinraza evrysdi " +
  "botox dysport xeomin tamiflu paxlovid truvada descovy biktarvy genvoya triumeq epclusa harvoni mavyret keytruda opdivo tecentriq avastin herceptin " +
  "gleevec revlimid velcade tamoxifen arimidex femara " +
  "celebrex tylenol motrin advil aleve toradol ofirmev exparel marcaine sensorcaine naropin nesacaine carbocaine xylocaine precedex diprivan " +
  "amidate ketalar versed anectine quelicin zemuron nimbex bridion bloxiverz robinul zofran reglan decadron benadryl pepcid emend " +
  "aloxi haldol inapsine narcan dilaudid demerol sublimaze ultiva sufenta levophed giapreza vasostrict isuprel primacor nipride cleviprex " +
  "cardene brevibloc nitro ancef kefzol cefotan mefoxin vancocin cleocin angiomax lovenox arixtra pitocin methergine hemabate cytotec " +
  "dantrium ryanodex intralipid akovaz biorphen anjeso caldolor dsuvia byfavo ryzodeg afrezza stimate ddavp fibryga riastap praxbind " +
  "antabuse chantix zyban andexxa ceprotin thrombate zyrtec claritin allegra xyzal astelin nasonex";

/** S-771: the diseases above. */
export const diseaseWords: ReadonlySet<string> = new Set(DISEASES.split(" "));
/** S-427: the words above, which are nobody's name in a name's place. */
export const signWords: ReadonlySet<string> = new Set(`${SIGNS} ${DISEASES} ${DRUGS}`.split(" "));
export const gasWords: ReadonlySet<string> = new Set(`${WORDS} ${SIGNS} ${DISEASES} ${DRUGS} ${EPONYMS} ${PROCEDURES} ${SHORT_FORMS}`.split(" "));
/** S-629: operations, devices and signs that carry a surname. */
export const eponyms: ReadonlySet<string> = new Set(EPONYMS.split(" "));
/** The words that show another case on a line, though no setup lists them ("crani", "bronch", "ex lap", "fem pop"). */
export const caseForms: ReadonlySet<string> = new Set(`${EPONYMS} ${PROCEDURES} ${SHORT_FORMS} ${CASE_FORMS}`.split(" "));
