/**
 * S-592: hospitals that go by a person's whole name, or by two words that read as a surname and a given name ("Loma Linda").
 * One that is not here is left owed until the resident has it in Gas (listCells.ts). Lower case, no points. No I/O.
 */
const NAMED_FOR = new RegExp(
  "^(?:abigail wexner|albert einstein|alfred (?:i )?dupont|alice peck day|anna jaques|anne arundel|arnold palmer|audie murphy|bascom palmer|ben taub|beth israel|carl vinson|carson tahoe|clara maass|" +
    "clement zablocki|dana farber|dell seton|fiona stanley|fox chase|george washington|helen (?:devos|hayes|keller)|henry ford|jefferson abington|jennie (?:edmundson|stuart)|jesse brown|joe dimaggio|" +
    "john c lincoln|john muir|john peter smith|john radcliffe|jules stein|kelsey seybold|louis stokes|lucile packard|martha jefferson|martin luther king|" +
    "mary (?:bridge|free bed|greeley|hitchcock|imogene bassett|immaculate|lanning|washington)|michael (?:debakey|garron)|milton hershey|monroe carell|morgan stanley|moses cone|" +
    "nathan littauer|penn state|peter (?:lougheed|maccallum)|phoebe putney|richard roudebush|robert packer|robert wood johnson|roger williams|ronald reagan|sarah bush lincoln|sidney kimmel|" +
    "t j samson|the alfred|theda clark|thomas jefferson|virginia (?:commonwealth|mason)|walter reed|william beaumont|winnie palmer|" +
    "corpus christi|loma linda|sinai grace|king (?:abdulaziz|david|edward|fahd|faisal|george|khalid)|prince (?:alfred|charles|george|henry|philip)|princess (?:alexandra|margaret)|" +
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
const SYSTEM = /^(?:ascension|atrium|banner|baylor|beaumont|corewell|duke|emory|geisinger|grady|hca|hopkins|inova|intermountain|kaiser|legacy|mayo|medstar|methodist|monash|montefiore|novant|nyu|peacehealth|piedmont|sentara|stanford|sutter|thr|uc|uchealth|unc|upmc|ut|wellstar) /;
const TOWN = / (?:allen|aurora|clayton|clifton|clinton|douglas|emanuel|eugene|forsyth|franklin|gilbert|henry|irving|lane|leigh|marcus|moses|murray|raleigh|rex|trenton|vernon|warren|wayne|winthrop)$/;

/** Whether these words, lower case and without points, are such a hospital's name. An initial may be left out or not. */
export function namedPlace(words: readonly string[]): boolean {
  return [words, words.filter((w) => w.length > 1)].some((all) => {
    const name = all.join(" ");
    return NAMED_FOR.test(name) || VETERANS.test(name) || (SYSTEM.test(name) && TOWN.test(name));
  });
}
