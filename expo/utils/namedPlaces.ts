/**
 * S-592: hospitals that go by a person's whole name, or by two words that read as a surname and a given name ("Loma Linda").
 * One that is not here is left owed until the resident has it in Gas (content/acgme/listCells.ts). Lower case, no points. Written from general knowledge, not from a
 * source, so it is not whole. No I/O.
 */
const NAMED_FOR = new RegExp(
  "^(?:abigail wexner|albert einstein|alfred (?:i )?dupont|alice peck day|ann arbor|anna jaques|anne arundel|arnold palmer|audie murphy|bascom palmer|ben taub|beth israel|carl vinson|carson tahoe|clara maass|" +
    "clement zablocki|dana farber|dell seton|fiona stanley|fox chase|george washington|helen (?:devos|hayes|keller)|henry ford|jefferson abington|jennie (?:edmundson|stuart)|jesse brown|joe dimaggio|" +
    "john c lincoln|john muir|john peter smith|john radcliffe|jules stein|kelsey seybold|louis stokes|lyndon (?:b |baines )?johnson|lucile packard|martha jefferson|martin luther king|" +
    "mary (?:birch|bridge|free bed|greeley|hitchcock|imogene bassett|immaculate|lanning|washington)|michael (?:debakey|garron)|milton hershey|monroe carell|morgan stanley|moses cone|" +
    "nathan littauer|ng teng fong|penn state|peter (?:lougheed|maccallum)|phoebe putney|richard roudebush|robert packer|robert wood johnson|scott white|roger williams|ronald reagan|sarah bush lincoln|shawn jenkins|sidney kimmel|" +
    "t j samson|the alfred|theda clark|thomas jefferson|virginia (?:commonwealth|mason)|walter reed|william beaumont|winnie palmer|" +
    "corpus christi|smith northview|loma linda|sinai grace|king (?:abdulaziz|david|edward|fahd|faisal|george|khalid)|prince (?:alfred|charles|george|henry|philip)|princess (?:alexandra|margaret)|" +
    "queen (?:alexandra|charlotte|elizabeth|mary|victoria)|royal (?:albert|alexandra|alfred|prince|victoria))(?: |$)",
);
/** Of the Veterans Affairs. Many are common names, so one of these is a hospital only with "VA" after it. */
const VETERANS = new RegExp(
  "^(?:aleda lutz|alvin york|bill (?:hefner|young)|bob stump|bruce carter|carl hayden|chalmers wylie|charles george|charlie norwood|dwight eisenhower|edith nourse rogers|edward (?:boland|hines)|" +
    "franklin (?:delano )?roosevelt|franklin sousley|george (?:o'brien|wahlen)|harry truman|hefner|hershel (?:woody )?williams|hunter holmes mcguire|jack montgomery|" +
    "james (?:haley|lovell|peters|quillen|van zandt)|jennifer moreno|jerry pettis|john (?:dingell|heinz|mcclellan|pershing)|jonathan wainwright|joseph (?:maxwell )?cleland|louis johnson|" +
    "luke weathers|malcom randall|margaret cochran corbin|michael crescenz|olin teague|oscar johnson|overton brooks|ralph johnson|raymond murphy|robert dole|robley rex|sam rayburn|" +
    "samuel stratton|sonny montgomery|spark matsunaga|thomas creek|tibor rubin|william (?:middleton|jennings bryan dorn))(?: .*)? (?:va|vamc|veterans|fhcc)(?: |$)",
);
/** Health systems and universities, and the given names that are towns or streets too: "Emory Clifton", "Kaiser Vallejo". */
const SYSTEMS =
  "ascension|atrium|banner|baylor|beaumont|corewell|duke|emory|geisinger|grady|hca|hopkins|inova|intermountain|kaiser|legacy|mayo|medstar|methodist|monash|montefiore|novant|nyu|peacehealth|piedmont|sentara|stanford|sutter|thr|uc|uchealth|unc|upmc|ut|wellstar";
/** S-620: more of them, which stand before a hospital's name ("UCLA Ronald Reagan") and never before a town alone. */
const MORE_SYSTEMS = "advocate|dignity|harris health|mainline|mgh|musc|nemours|northwell|norton|nyp|ohsu|orlando health|penn|rutgers|scripps|sharp|ssm|tufts|uab|ucdavis|uci|ucla|ucsd|ucsf|umass|uofl|usc|utsw|uva|uw|vcu|yale";
const SYSTEM = new RegExp(`^(?:${SYSTEMS}) `);
const BEFORE = new RegExp(`^(?:${SYSTEMS}|${MORE_SYSTEMS}) `);
/** S-621: hospitals and systems called by one word, which is a surname or no word at all: "Moffitt B" is a floor, not a person. */
const ONE_WORD = new RegExp(
  `^(?:${SYSTEMS}|${MORE_SYSTEMS}|abbott|abington|baptist|barnes|baystate|bayview|bellevue|bridgeport|brigham|carilion|cedars|christiana|cleveland|cooper|crozer|dartmouth|einstein|elmhurst|erlanger|eskenazi|` +
    "faulkner|froedtert|grossmont|hackensack|harborview|harris|hennepin|hermann|highland|hoag|huntington|jackson|jacobi|jefferson|kapiolani|lahey|langone|lenox|lincoln|loyola|lurie|magee|maimonides|" +
    "maricopa|moffitt|morristown|nationwide|northside|northwestern|ochsner|orlando|overlook|parkland|prentice|queens|rady|regions|riley|riverside|rush|shands|shadyside|sinai|stroger|swedish|temple|tisch|tulane|" +
    "vanderbilt|wakemed|weiler|yale|zale|zuckerberg|guy's|john's|royal)$",
);
export const placeWord = (word: string): boolean => ONE_WORD.test(word);
const TOWN = / (?:allen|aurora|clayton|clifton|clinton|douglas|emanuel|eugene|forsyth|franklin|gilbert|henry|irving|lane|leigh|marcus|moses|murray|raleigh|rex|trenton|vernon|warren|wayne|winthrop)$/;

/** Whether these words, lower case and without points, are such a hospital's name. An initial may be left out or not. */
export function namedPlace(words: readonly string[]): boolean {
  return [words, words.filter((w) => w.length > 1)].some((all) => {
    const name = all.join(" ");
    return NAMED_FOR.test(name) || (BEFORE.test(name) && NAMED_FOR.test(name.replace(BEFORE, ""))) || VETERANS.test(name) || (SYSTEM.test(name) && TOWN.test(name));
  });
}
