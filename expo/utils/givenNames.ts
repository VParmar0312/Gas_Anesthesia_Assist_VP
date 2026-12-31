/**
 * S-338: common first names, so the name rule after the age (content/acgme/laterNames.ts) can tell "62M Neil Stone
 * ureteroscopy", a full name, from "62M Example Stone removal", a surname and a case. The rule for names beside
 * an identifier (S-572, utils/deidentify.ts) reads it too.
 * The list is general; a first name that is not in it is still taken as an unknown word. One common name is
 * left out because tests/product-copy.test.ts (C-28) reads it as a vendor name.
 */
const GIVEN =
  "aaron abdul abe abel abigail abner abraham ada adaeze adam adan adebayo adela adele adeline adil aditi aditya " +
  "adrian adriana agatha agnes agnieszka ahmad ahmet aidan aiko aileen aisha ajay akash akira alan albert alberto " +
  "alden alec alejandra alejandro alessandro alex alexa alexander alexandra alexis alfonso alfred alfreda alfredo " +
  "ali alia alice alicia alina alisa alison allan allen allison alma alonzo alphonse althea alton alva alvaro " +
  "alvin alyssa amal amanda amar amara amari amber amelia amina amir amira amit amos amparo amrita amy ana anand " +
  "ananda anastasia anastasio anders andre andrea andres andrew andy ang angel angela angeles angelica angelina " +
  "angelo anh anil anish anita anjali ankit ankur ann anna annabelle anne annette annie anouk ansel anthony " +
  "antoine antoinette antone antonia antonio anu anwar aoife aparna april archer ariadne ariana ariel arjun arlen " +
  "arlene arlo armando armida arnie arnold arnulfo art arthur arturo arun arvind asad asha ashe asher ashley " +
  "ashok asif athena atul aubrey audrey august augusta augustus aurelia aurora austin ava avis ayesha aylin aziz " +
  "azucena babak bach bala bao barbara barney barry bashir basil basilia bea beatrice beatriz beau becky bela " +
  "belinda bella ben benedict benita benjamin benny bernadette bernard bernice bernie bert bertha bertram bessie " +
  "beth bethany beto betsy bettina betty beulah beverley beverly bharat bhavna bill billy bina binh birgit bjorn " +
  "blaine blair blake blanca bob bobby bonita bonnie boris boyd brad braden bradford bradley branden brandi " +
  "brandon brandy brenda brendan brent brett brian briana brianna brice bridget bridgett bridgette brittany " +
  "bronson bronwyn bruce bryan bryant bryce burt byron caitlin caleb callum calvin cam camila camille candace " +
  "candice cara carey caridad carissa carl carla carlo carlos carlton carlyle carmela carmen carmine carol " +
  "carolina caroline carolyn carrie carson carter cary casey cassandra cassie catalina catherine cathy cecil " +
  "cecile cecilia cedric celeste celia celina celine cesar chad chan chandler chandra chang channing charlene " +
  "charles charley charlotte charmaine chase chau chauncey chelsea cher cheri cherie cheryl chester chet chiara " +
  "chidi chinedu chioma chita chloe cho chong chris christa christi christian christie christina christine " +
  "christopher chu chun ciara cindy claire clara clare clarence clark claudia clayton clemente cleo cleta " +
  "cleveland clifford clifton clint clinton clyde cody colby cole coleman colin colleen collin colt concetta " +
  "concha cong connie connor conrad constance consuelo cooper cora cordelia corey corinne cormac cornelia " +
  "cornelius cory courtney coy craig cristina cruz cuca cullen cuong curt curtis cy cynthia cyril cyrus dai daisy " +
  "dale dalia dallas dalton damian damien damon dan dana dane daniel danielle danny daphne daren darin darius " +
  "darla darlene darnell darrel darrell darren darryl daryl dashawn dat dave david davy dawn deacon dean deana " +
  "deandre deanna deanne deb debbie deborah debra deena deepa deepak deidre deirdre del delbert delfina delia " +
  "delmar delores deloris demarcus demetrius dena denis denise dennis denny denver deon derek derrick " +
  "deshawn desiree desmond dev devin devon dexter dhruv diana diane diann dianna dianne diego dien dilip dillon " +
  "dimitri dina dinesh dinh dino dion dionne dirk divya dixie dixon dmitri doan dolly dolores domingo dominic " +
  "dominick dominique don donald donna donnell donnie donovan dora dorian doris dorothea dorothy dorthy dottie " +
  "doug douglas drew duane duc dudley dulce duncan duong dustin dwayne dwight dylan earl earlene earline earnest " +
  "easton ebenezer ebony eddie eden edgar edith edmond edmund edmundo edna eduardo edward edwin edwina effie " +
  "efrain eileen elaine elba eldon eldridge eleanor eleanora elena eli elias elif elijah elisa elisabeth elise " +
  "elisha elizabeth ella ellen ellery ellie elliot elma elmer elmo eloise elroy elsa elsie elton elva elvin " +
  "elvira elvis elwood emanuel emeka emerson emery emil emile emilia emilio emily emma emmanuel emmett emmy " +
  "enedina enid enrique enzo epifanio eric erica erik erin erma erna ernest ernesto ervin esau esme esmeralda " +
  "esperanza essie esteban estela estella estelle ester esther ethan ethel ethelyn etta eugene eugenia eula eun " +
  "eunice eustace eva evan evangeline eve evelyn everett ezekiel ezra fabio faisal faith fannie farah farhan " +
  "farid fariha fatima fatou faustino fay faye fe federico felecia felicia felicity felipe felix feng fermin fern " +
  "fernando fidel finn fiona fionn fletcher flo flor florence flossie floyd forrest foster fran frances francesca " +
  "francine francis francisco frank frankie franklin franz fred freda freddie freddy frederick fredrick freya " +
  "frida frieda fritz gabriel gabriela gail ganesh gao gareth garland garrett garry garth gary gaurav gavin geeta " +
  "gemma gena genaro gene geneva genevieve geoffrey george georgette georgia georgie georgina gerald geraldine " +
  "gerard gerardo geri germaine gertrude gia giang gil gilbert gilda gina ginny giovanni gita giulia gladis " +
  "gladys glen glenda glenn glenna gloria goldie gonzalo gopal gordon grace gracia gracie graciela grady grant " +
  "granville grayson greer greg gregory greta griffin grover guadalupe guang gui guillaume guillermo guo gus " +
  "gustavo gwen gwendolyn gwyn hai hal hale hallie hamza hana hank hannah hans hao hari harlan harley harmon " +
  "harmony harold harper harriet harriett harris harrison harry harsh haruto harvey hassan hattie haydee hayden " +
  "hayes hayley hazel heather hector heidi helen helena helene helga hema henrietta henry herb herbert heriberto " +
  "herman herminia hershel hester hettie hien hieu hilario hilda hira hiram hiroshi hoa hoai hoan hoang hobart " +
  "hollis holly homer hong hope horace hortense hosea houston howard hoyt hua huan huang hubert hugh hugo hui " +
  "huma humberto hung hunter huong huy huyen hyacinth hye hyo hyun ian ibrahim ibrahima ida ignacio ignatius igor " +
  "ike ila ilene ima imani imelda imogene imran ina india indira ines inez inga ingeborg ingrid inocencia iola " +
  "ira irene irfan iris irma irvin irving irwin isaac isabel isabella isabelle isadore isaiah isha isidro isla " +
  "ismael israel iva ivan ivana ivy ja jacinto jack jackie jacklyn jackson jacob jacqueline jacques jada jade jae " +
  "jaime jake jamal jamar jamel james jami jamie jan jana jane janelle janet janette janice janie janine janna " +
  "jared jarrod jarvis jasmine jason jasper javad javier jax jay jaya jayne jean jeanette jeanie jeanine jeanne " +
  "jeannie jeb jed jeff jefferson jeffery jeffrey jenna jennie jennifer jennings jenny jerald jeremiah jeremy " +
  "jeri jermaine jerome jerrod jerry jess jesse jessica jessie jesus jewell ji jia jian jiang jie jill jim jimmy " +
  "jin jing jiro jo joan joann joanna joanne joaquin jodi jodie jody joe joel joey johan johanna john johnathan " +
  "johnnie johnny jolene jon jonathan joni joon jordan jorge jose josefa josefina joseph josephine josh joshua " +
  "josie josue jovan joy joyce ju juan juanita jude judith judson judy jules julia julian juliana julianne julie " +
  "juliet julio julius jun june jung juniper justin justina justine jyoti kabir kai kaitlyn kala kali kamal " +
  "kamala kang kanti kaori kara karan karen karim karin karina karl karla karyn kasey katarzyna kate katherine " +
  "kathi kathie kathleen kathrine kathryn kathy katie katrina katya kavita kay kaye kayla ke kecia keisha keith " +
  "kellie kelly kelsey kelvin ken kendra kenji kennedy kenneth kenny kent keri kermit kerri kerry kevin khadija " +
  "khai khalid khanh khoa ki kieran kiet kieu kim kimberley kimberly kip kiran kirby kirk kirsten kitty klaus " +
  "knox kobe kofi kong kris krista kristen kristi kristie kristin kristina kristy krystal kumar kun kurt kurtis " +
  "kwame kwan kwang kyle kyo kyra kyung lacey ladonna lakshmi lamar lan lana lance laney lang laronda larry lars " +
  "lashawn lashonda latisha latonya latoya latrice laura lauren laurence lauretta laurie laverne lavonne lawanda " +
  "lawrence layla layne leah leanna leanne leda lee leela leif leigh leila leland lemuel len lena lenny lenora " +
  "lenore leo leon leona leonard leopold leopoldo leota leroy lesa lesley leslie lester leta letha leticia " +
  "letitia lettie levi lewis lex lexie liam lian liang libby lien lila lilian lillian lillie lily lina linda " +
  "lindsay lindsey ling linh lino linus linwood lionel lisa lisette liv liz liza lizzie lloyd logan loi lois lola " +
  "lon lonnie lonny loraine loren lorena lorenzo loretta lori lorna lorraine lottie lou louella louis louisa " +
  "louise lourdes lowell loyd lu lua luan luann luc luca lucas lucia luciana lucien lucile lucille lucinda " +
  "lucretia lucy ludmila luella luis luisa luke lula luong lupe lupita luther luz lydia lyle lyman lynda lynette " +
  "lynn lynne lyra mabel mable mack mackenzie madeline madge madhu madison mae magda magdalena maggie mahmoud mai " +
  "mala malcolm malik mamie mamta mandy manish manny manuel manuela mara marc marcel marcelino marcella marcelle " +
  "marcia marcin marco marcos marcus margaret margarita margery margie margo margot marguerite mari maria mariah " +
  "marian mariana marianne maribel maricela marie marietta marilee marilyn marina mario marion marisa marisol " +
  "marissa maritza marjorie marjory mark markus marla marlene marlin marlon marquita marsha marshall marta martha " +
  "martin marty marva marvin mary maryann maryanne maryellen marylou mason mateo mathew matilda matt matteo " +
  "matthew mattie maude maura maureen maurice mauricio mauro mavis max maximo maxine maxwell may maya maybelle " +
  "mckinley meagan meena meera megan mehmet mei melanie melba melinda melisa melissa melva melvin mercedes " +
  "meredith merlin merrill mervin meryl mia miao micah michael micheal michele michelle mickey mien mignon miguel " +
  "mik mike milagros milan mildred miles millard millicent millie milo milton mimi min mina mindy minerva ming " +
  "minh minta mira miranda miriam misty mitch mitchell mitzi modesto moe mohamed mohammad mohammed mohan moises " +
  "mollie molly mona monica monika monique monroe monte monty morgan mose moses moshe muhammad mukesh muriel " +
  "murray mustafa myles myra myrna myron myrtle myung nadia nadine nalini nam nan nancy nando nanette nannie " +
  "naomi nasir natalia natalie natasha nathan nathanial nathaniel natividad naveed naveen neal ned neel neena " +
  "neeta neha neil nelida nell nellie nelly nelson nettie neva neville nga ngan ngoc ngozi nhan nhi nhu nhung nia " +
  "niamh nian nicholas nichole nickolas nicky nico nicolas nicole nida nieves nigel nikhil niko nikolai nila nina " +
  "ning nisha nita noah noel noelle nola nolan nona noor nora norbert noreen norma norman norris nova oanh " +
  "octavia octavio odell odessa odette ofelia ok ola oleg olen olena olga oli olin olive oliver olivia ollie " +
  "oluwaseun oma omar omari omer ona oneida opal ophelia ora oralia oran oren orion orla orlando orly orville " +
  "oscar osvaldo oswald otha otis ottis otto owen oz ozzie pablo paco padma paige palmer paloma pam pamela pankaj " +
  "paris parvati pascal pasquale pat patrice patricia patrick patsy patti patty paul paula paulette paulina " +
  "pauline pauly pavel paxton paz pearl pearlie pedro peggy pei penn penny pepe percival percy perla perry pete " +
  "peter petra petronella phat phil philip phillip phoebe phoenix phong phu phuc phung phuong phyllis piedad " +
  "pierre pilar pio piotr piper placido polly pooja poppy porter portia pradeep prakash pranav prem preston priti " +
  "priya priyanka prudencio qi qiang qin qing qiu quan quang queenie quentin qui quincy quinn quoc quy quyen " +
  "quynh rachel rafa rafael rafi rahul raj raja rajesh rajiv rakesh raleigh ralph rama ramesh ramiro ramon ramona " +
  "ranae randal randall randell randi randolph randy rani rania raphael raquel rashid rashida rashmi raul ravi " +
  "ray rayford raymon raymond raymundo reba rebecca rebekah rees refugio regan reggie regina reginald regis reid " +
  "reinaldo rekha remedios remy ren rena renae renata rene renee renita renu reshma reta retha reuben rex reyes " +
  "reyna reynaldo reza rhea rhett rhoda rhonda rhys ri ricardo richard richie rick rickey rickie ricky riley rin " +
  "rina rita ritu rob robbie robby robert roberta roberto robin robyn rocco rochelle rocio roderick rodney " +
  "rodolfo rodrigo rogelio roger rohan rohini rohit roisin roland rolando rolf rolland roma roman romeo romy ron " +
  "ronald ronan ronda rong ronnie ronny roosevelt rory rosa rosalba rosalia rosalie rosalind rosalyn rosanna " +
  "rosanne rosario roscoe rose roseann roseanne rosella rosemarie rosemary rosetta rosie roslyn ross rowan rowena " +
  "roxanne roxie roy royce ru ruben ruby rubye rudolf rudolph rudy rueben rufino rufus rui rupa rupert russ " +
  "russell rusty ruth ruthie ryan ryo saad sabrina sachin sade sadie saeed sakura sallie sally salma salome " +
  "salvador sam samantha samir sammie sammy samuel sana sandra sandy sanford sanjana sanjay santa santiago santos " +
  "santosh sapna sara sarah sarita sasha saul saundra savanna scott scottie scotty sean sebastian sed seema " +
  "selena seo serafina serena serenity sergio seth seung seymour shan shana shanda shane shanice shanna shannon " +
  "shanta shari sharlene sharon sharron shaun shauna shawn shawna sheena sheila shelby sheldon shelia shelley " +
  "shelly shelton shelva shen sheng sheree sheri sherlyn sherman sherri sherrie sherry sherwood shirlee shirley " +
  "shiv shobha shreya shu shui sid siddharth sidney sigrid sik silas silvester silvia silvio simeon simon simona " +
  "simone simran sinead siobhan sita skye sofia soledad solomon sonal sonia sonja sonny sonya soo sophia sophie " +
  "soren spencer stacey stacie stacy stan stanley stefan stefanie stefano stella stephan stephani stephanie " +
  "stephany stephen stephon steve steven stevie stewart stormy stuart su sudha sue suk sulema sullivan suman " +
  "sumit sung sunil sunita suraj suresh susan susana susanna susanne sushma susie sutton suzanne suzette svetlana " +
  "swati sybil sydney syl sylvan sylvester sylvia tabatha tabitha tad tadeusz takashi talia tamara tami tamika " +
  "tammi tammie tammy tania tanisha tanya tara tariq tasha tatiana tatum tawana taylor ted teddy tendai teo " +
  "teresa teri terra terrance terrell terrence terri terry tess tessa thad thaddeus thai thalia tham thandiwe " +
  "thanh thao thea theda thelma theo theodore theresa therese theron thi thiago thien thinh thoa thomas thor " +
  "thuan thurman thuy tien tiffani tiffany tim timmy timothy tina tisha tito toan tobias tod todd tomas tomasa " +
  "tomasz tomeka tommie tommy toney toni tonia tonja tony tonya topher tori toribio tory tracey traci tracy tran " +
  "trang travis trent trenton tressa trevor trey tri tricia trina trinh trini trinity tripp trisha tristan trong " +
  "troy truc trudy truman trung truong tuan tucker tuong tuyen tuyet twila ty tyler tyra tyree tyron tyrone tyson " +
  "uday ula ulysses uma umar una ursula usha uyen val valarie valente valentin valentina valentine valeria " +
  "valerie vance vanessa vaughn veda veena velma velva venkat venus vera verda vern verna vernell vernice vernon " +
  "verona veronica vi vic vicente vicki vickie vicky victor victoria vida vidya vien viet vijay vikas vikki " +
  "vikram vilma vimal vinay vince vincent vincenzo vinh vinod viola violet violeta virgie virgil virginia vito " +
  "viv vivek vivian vivien von vu vuong vy wade wallace wally walt walter wanda warren watson wayne webb wei " +
  "weldon wendell wendy werner wes wesley weston whitney wilber wilbert wilbur wiley wilford wilfred wilfredo " +
  "wilhelmina will willa willard william willie willis willow wilma wilton winford winfred winifred winnie winona " +
  "winston wojciech woodrow wu wyatt xander xavier xia xian xiao ximena xin xing xiu xu xuan xue yadira yael yan " +
  "yancy yang yao yara yash yasmin yelena yesenia yi ying yolanda yong yoo yoon yosef yoshiko yu yuan yue yuki " +
  "yumi yun yuri yusuf yvette yvonne zachariah zachary zack zahid zainab zane zara ze zeke zelda zelma zen zeynep " +
  "zhen zheng zhi zhong zhu zi zia zion zoe zoila zola zora zoya zulema zuri";
/** More first names, typed by hand from many languages in one sweep (22 Dec 2026), after "Lukas" and "Hiroyuki" were
 * missing: a listed first name is what tells "Lukas Burns" from a surname and a burn. */
const MORE_GIVEN =
  "aarav aarti abdallah abdelrahman abdulla abdullah abena abeni abhay abhinav abhishek abimbola abiodun achieng " +
  "adalberto adama adanna adarsh addison adeola adesola adewale adjoa adnan adolfo adriano afia agata agostino agus " +
  "agustin ahlam aiden ailsa aine aishwarya aissatou aisyah akhil akihiko akihiro akiko akosua akram akshay akua " +
  "akwasi alaa alasdair alberta aldo aled aleksander aleksandra alessandra alessia alessio alfio alicja alistair " +
  "aliyah alok alondra ama amadou amalia aman amani amare ambika ambra ambrosio amedeo amelie aminata amisha amjad " +
  "amol amr amrit anahi anais anant ananya anas anastazja andrzej angharad angus anibal aniket anja anjana ankita " +
  "annabel annalisa annamaria anneke anneliese annelise annika annunziata antje antonella antonello antonietta " +
  "anupam anuradha anurag anusha aoibhinn araceli aravind archana arianna arielle arkadiusz armanda armandina " +
  "arnaldo arnaud arnav arpita aruna arushi ashish ashlyn ashwin asma asmita aspen assunta astrid asuka aubree " +
  "aurelie aurelien aurelio avery avinash avni awa ayaka ayanda ayman ayo ayodele ayoub ayumi ayush azadeh aziza " +
  "babatunde bagus bahar bahram bailee baltazar bambang baptiste bartolo bartosz bashar basma bassam battista beata " +
  "beate behrouz belen benedetta benedetto benito benoit bernadine bernardo bernd bhaskar bhavesh bhavin bianca " +
  "bich bijan bilal binta bipin birgitta bjarne bjorne blaithin blandine blessing bogdan boguslaw bongani boubacar " +
  "bozena braxton brayden braydon breda brianne brigid brigitte britta brody bronagh brooklyn brunella bruno brynn " +
  "bryson budi bukola burkhard caden cadence caiden caitriona callie calogero camden cameron camilla campbell " +
  "candelaria capucine carlotta carly carmelo carsyn catarina caterina catriona cayden celestino chandan chantal " +
  "charu cheikh cheyenne chiamaka chidera chidinma chike chimamanda chinelo chinh chinonso chinwe chinyere chirag " +
  "chitra chiyo christof christoph christopherson chukwuemeka ciaran cillian cinzia ciro citra claudio claus " +
  "clemence clementine clodagh colm colton conall concettina conor corbin corentin corrado cosimo cristian " +
  "cristiano cristobal cyrille czeslaw dafydd dagmar dagoberto daichi daiki daisuke daithi dakota dalal damiano " +
  "damir damodar daniela dante danuta dao dario dariusz darshan darya davide dawid dax daxton debora declan deepika " +
  "deepti delfino delphine demetrio dermot desta destiny detlef devi devika devonte dewi dhanush dhara dhaval " +
  "dheeraj dian diarmuid didier diem dieter dieu diletta divyesh dmitriy dmytro domenica domenico donal donatella " +
  "dorota dorothee dragan dung dusan eamon ebele ebube edgardo edoardo edouard efren efua ehsan eiji eilidh eilis " +
  "eimear ejike ekene ekta eladio eleazar eleonora elettra elham eliana elisabetta eliseo elke ellis eloisa " +
  "elzbieta emad eman emanuela emanuele emer emiko emiliano emilie emilija emmaline emmanuella emmanuelle endang " +
  "enrica enrico eoghan eoin epifania erick ermanno ernestina eryk esha eshe estefania etienne etsuko ettore euan " +
  "eugenio eusebio evaristo everardo ewa ewan ewelina ezequiel fabiana fabien fabienne fabrice fabrizio facundo " +
  "faiza fanta faraz farhad fariba farida faris farooq farrah fatimah faustina fausto fawzi federica feliciano " +
  "felicie feliks femi feras ferdinando fereshteh fergus fernanda fiachra fidelia filippo filomena finbar finley " +
  "finnegan fionnuala fiorella firouz fitri flavia flavio florencio florentino florian folake franca francesco " +
  "francisca franck franco francois francoise friederike friedrich fulgencio fumiko fumio funmilayo gael gaelle " +
  "gaetan gaetano gagan gage gaia galina gargi gaspar gautam gayatri gebre gennaro geraint gerhard ghada ghassan " +
  "ghislaine giacomo gianfranco gianluca gianna gianni gianpaolo giao gilberto gilles gimena ginevra gino " +
  "gioacchino giorgia giorgio giovanna girish giselle giuliana giuliano giuseppe giuseppina giustina gokul goran " +
  "gottfried govind graeme grainne graziella grazyna gregorio greig griselda grzegorz gudrun guglielmo gugu guido " +
  "guillermina gunnar gunter gunther gurpreet gwenaelle gwyneth habib habiba hadi hadiza hafsa hailey haitham haley " +
  "halima halina hamed hamid hamish hanako hanan hanh hani hanne hannelore hardik haresh harini harish harlow " +
  "haroon harpreet harshad haruka haruki haruko harumi hashim hassane heath heba heike heliodoro helmut hemant " +
  "hendra hendrik henri henrik henryk herlinda hermelinda hermenegildo hernan herve hideki hideo hildegard himanshu " +
  "hipolito hiroaki hiroki hiroko hiromi hiroto hiroyuki hisako hisham hitesh hitomi holden honore hooman horacio " +
  "hossein houda hristo huda hudson hue hugues huguette hussain hussein hyeon iain ibironke ichiro idris idrissa " +
  "ieuan ifeanyi ifeoma ikechukwu iker ilaria ilse imad iman imara immacolata indah indrani inge inmaculada innes " +
  "iona irina irineo irmgard iryna isabeau isaias isamu isatou ishaan ishan ishita isidora ismail issa itsuki itzel " +
  "ivano ivonne iwona izabela izaiah izumi jabari jaber jabulani jace jacek jaden jadwiga jadyn jagdish jagjit " +
  "jaiden jairo jakub jalal jalen jamila janae janusz jarek jaroslaw jaspreet jatin javiera jawad jaxon jaxson " +
  "jayant jayden jayesh jaylen jaylin jelani jelena jens jeremie jerzy jesusa jignesh jimena jiri jitendra joachim " +
  "joaquina jocelyne jochen joko jolanta jordyn josef josephina josette josip journey jovita jozef juana julianna " +
  "julien juliette junichi junko jurgen justino justyna jutta jyotsna kaden kadence kagiso kaiden kailey kaitlin " +
  "kaito kajal kajsa kaleb kaleigh kalpana kamau kamil kamlesh kamran kamryn kana kanchan kaoru kareem karima " +
  "karissa karlee karol karolina karsten karthik kartik kasen kasia katarina katelyn katja katrin katsumi katsuo " +
  "kaushik kaveh kaylee kayleigh kaylin kayvan kazimierz kazue kazuhiro kazuki kazuko kazuo kazuya keaton kedar " +
  "keegan kehinde keiko keisuke kendal kendall kendrick kenichi kenley kennedi kenta kerstin keshav ketan ketut " +
  "khadijah khadijeh khaled khalil khloe khoi kiara kiera kinga kingston kinley kinsley kipchoge kiranjit kirsty " +
  "kishore kiyoshi kjell koichi koji kolton komal konrad konstantin krishna krishnan krystyna krzysztof ksenia " +
  "kumiko kunal kusum kwabena kwaku kwasi kwesi kyler kylie kyndall lachlan lacy laetitia laleh lalita lamberto " +
  "lamia landon landyn larisa latasha laure laurent laurianne lauro lavanya layth layton lea leandra leandro lech " +
  "leighton lennox leocadia leonardo leonel leonie leonor leopoldina lerato lestari leszek letizia leyla liana " +
  "liborio lidia lieu lilliana lilyana lincoln lindiwe lisandro livia ljubica loan loic londyn lorcan loredana " +
  "lorella lorenza loris lothar lowri lubna lubomir luce luciano lucie lucjan lucrecia ludmilla ludovic luigi " +
  "luigia luigina lukas lukasz lyla lyric macario maciej maddalena maddox madeleine madelyn madhav madhavi madhuri " +
  "madilyn maeve magali magdalene magnus maha mahdi mahesh mahmood mairead mairi majid makayla makena makenna " +
  "makenzie makiko makoto malachy malena malgorzata malia maliha malin malini mallika mamadou mamoru manabu manal " +
  "manasi mandla manfredi manoj manon manpreet marcelline marcello marcelo marcial marek maren margarete margarito " +
  "marged mariam mariama mariano mariella mariko marilena marine marinella marisela mariusz marley marlies martina " +
  "martine marwa marwan maryam marzena masaki masako masanao masanori masaru masashi masato masoud massimiliano " +
  "massimo mateusz mathias mathieu mathilde matias matilde mats matthias matthieu maud maurizia maurizio maxence " +
  "maximiliano maximino mayank mayra maysa mayumi mayur mbali mckayla mckenna mckenzie meenakshi megawati meghna " +
  "megumi mehdi mehran melania melchor mette mhairi micaela michela michiko midori mieko miguelina mihai miho mika " +
  "mikael mikayla mikey miki mikkel milena milind milos miloslav minako minoru mireille mirella mireya miroslav " +
  "misaki mitali mitsuko mitsuru miyuki mohit mohsen moira mojgan monserrat morag morgane morwenna mounir moussa " +
  "mpho mridula muireann mukul munira mustapha nabil nada nader nadezhda nadja nagesh naima naina najwa namrata " +
  "nana nandi nandini naoki naoko naoto narayan narciso narendra naresh naser nasim nasrin natale natalya nathalie " +
  "natsuki natsumi nawal nayeli nazanin nazzareno ndidi neelam neeraj neetu negar nella nereida nessa nestor nevaeh " +
  "nghia ngugi nguyet nhat niall nicanor nicola nicoletta nicolette nidal nidhi nihar niklas nikola nikolaus nilesh " +
  "nils nirav nirmala nishant nitin nivedita nkechi nkem nnamdi nneka noboru nobuko nobuo noelia noemie nomvula " +
  "norberto noriko nosipho noura nuala nunzia nunzio nurul nyambura nyla nyokabi obinna octaviano odalys odile " +
  "ogechi oisin oksana olaf olav oleksandr olgierd olivier oluwaseyi oluwatobi omid omkar omotola onyinye oonagh " +
  "orazio orlaith ornella osama osamu osian oskar otmar ottavia ottavio ousmane owain padmini padraic padraig " +
  "paisley palesa pallavi palmira paola paolo parag paresh parisa parker parth parviz pascale pascual pascuala " +
  "pasqualina patricio patrizia patrizio paulino paulo pavan pavithra pawel payam payton peadar perrine petar petr " +
  "peyton philippe phuoc pierangelo piergiorgio piero pierrette pietro pina piotrek piyush placida poonam porfirio " +
  "prabhakar prachi pradip praful prakriti pramod pranay prasad prashant pratik praveen preeti presley primitivo " +
  "priyam procopio przemyslaw puneet purnima putri putu quirino rabia radek radha radhika radoslaw raed raegan " +
  "raffaele raffaella raghav raghu raimundo rainer rajan rajeev rajendra rajni rakhi ramakrishna ramin ramzi rana " +
  "ranjit raphaelle rashi raven ravindra raymonde reagan reem reese refugia reiko reinhard remo renate renato " +
  "renaud renuka renzo rhianna rhiannon rhodri riccardo richa ridhi rigoberto rika rikuto rima rinaldo rini rishi " +
  "ritesh ritika rizky roksana romain romano romina romolo roque rosalinda rosaria rosaura roshan roshni rossana " +
  "rossella roswitha rowen roya ruairi ruaridh rubi ruchi rudo ruggero rukmini rupal rupesh ruqayyah rutger ryder " +
  "ryker rylan ryland rylee ryota ryszard ryuichi saba sabato sabine sachiko sadiki saeedeh safa safiya sagar sahar " +
  "sahil saidou sakshi salem salif salim salman salomon salvatore samar sameer samer samira samuele sandeep " +
  "sandrine sandro sangeeta sanjiv sanna santhosh santina santino santo saoirse sarala sarika saroj sathya satish " +
  "satoko satomi satoru satoshi saturnino saud saurabh savannah saverio savita sawyer saylor sayuri seamus " +
  "sebastiana segolene segun seiji sekou sepideh seren serenella sergei sergey servando setsuko settimio severine " +
  "severino seydou shabnam shadi shahin shahnaz shahram shailesh shaima shalini shankar shantanu sharad sharmila " +
  "shashi sheetal shigeru shikha shilpa shinichi shinji shirin shivani shizuka shobhana shoji shona shota shraddha " +
  "shreyas shruti shubham shun shunsuke sian siavash sibusiso siddhartha sienna signe sigrun silke silvana silvano " +
  "silverio silvestre silvina simonetta siofra siphiwe sipho siti sizwe skylar skyler slamet slavica slawomir " +
  "sloane smita sneha snezana socorro sohan soheil solange solveig sonali soraya sorcha soumya sri sridhar srinivas " +
  "sriram stanislav stanislaw stefania stephane stig subhash suchitra sudhir suharto sujata sukarno sukhdeep " +
  "sukhwinder suma sumaya sumiko sumitra sunanda surekha surendra surya sushant sushil sushila susumu sven " +
  "svetoslav swapna swapnil swathi sylvain sylvie szymon tadashi tadeo tadhg tafadzwa tahir taiwo takahiro takako " +
  "takao takeo takeru takeshi takumi talal tam tamas tamer tamiko tanguy tanmay tanner tanvi taras tarcisio tarek " +
  "tareq tatsuo tatsuya tatyana tawanda teagan teguh tejas temitope teodolinda teodora teodoro teofilo teruo tetsuo " +
  "tetsuya thabo thach thang themba thibault thierry thuc thulani tiana tiburcio tilda tinashe titilayo titus " +
  "tiziana tiziano toai tobiah tolu tolulope tomislav tommaso tomoko tomos tomoya torsten tosca toshiko toshio tove " +
  "trai trieu trine tristen trupti tsutomu tullio tunde tushar tyrell tyrese ubaldo uche uchenna ugo ugochi ulises " +
  "ulrich ulrike umberto umesh upendra urbano urmila ursel urszula usman ute utkarsh uwe vaclav vadim vaibhav " +
  "vaishali valentyna valeriano valerio vandana vanni varsha varun vasant vasily veronique vicenta vidhya vijaya " +
  "vikrant viktor viktoria vincenza vineet vinita violaine vipin vipul viraj virendra virgilio virginie virginio " +
  "vishal vishnu vita vitaly vittoria vittorio vivekanand viviana vlad vladimir vladislav volker volodymyr waclaw " +
  "wafa wahyu walid walther wanjiku wanjiru wassim wayan wenceslao werther widodo wiebke wieslaw wilfrido wilhelm " +
  "winfried witold wladyslaw wolfgang xaviere xiomara xochitl xzavier yaa yahir yamini yanira yannick yanti " +
  "yaroslav yasin yasir yasmeen yasmina yasuko yasuo yaw yemi yesica yetunde yevgeny yogesh yoichi yoko yolande " +
  "yoshi yoshie yoshio yosuke yousef youssef yudi yuichi yuji yukari yukiko yukio yulia yuliana yumiko yuriy yusra " +
  "yusuke yutaka yuto yuuki yuvraj yves yvon zachery zahra zainabu zaira zaki zander zanele zariah zayden zayn " +
  "zaynab zbigniew zdenek zeenat zeina zeinab zenaida ziad ziyad zodwa zofia zoltan zoraida zoran zubair zulma " +
  "zuzana zygmunt " +
  "heaven tom guy bailey brooke graham lane wren nate nick stu toby barb bess bette bev edie jen marge meg roz mercy ginger euphemia jeremias noemia artemia renaldo salvator angiolino";
export const givenNames: ReadonlySet<string> = new Set(`${GIVEN} ${MORE_GIVEN}`.split(" "));

/** Surnames that Gas also knows as ordinary words. They count as a name only right after another name word. */
const SURNAME_WORDS =
  "ball bear best better blank blunt bright buckley burch burr camp chance clement cloud coffee cotton cross das driver duval " +
  "early foley fontana fournier freed gentile gentle good hartmann hashimoto hazard herring judge lead lima " +
  "ludwig marchetti mayfield mayo morrow nash pak parks peak pemberton peng pounds power purse ridge rock roh roux " +
  "rule seals shields speed stafford star stock storm strong thurner tong true vo way wear wing wolff woods word words worth " +
  "york";
/** The same, for words that can open a case ("Stone removal", "Block, interscalene"): only right after a first name of
 * the list above. Parts of the body that are rare as surnames ("hand", "knee") are left out, so they stay. */
const CASE_WORDS =
  "an bang bank beach beam block box branch burns cage card case center chin close colon di diep do du east endo " +
  "fan fast field flood flow fort free gu hair hard he head held high hurt im in iron key keys la last le leak " +
  "light link lock loose lothrop low major marrow means mild minor mo monday near new night no north orringer ou pace pack palm " +
  "palms person pool poor prime quick ramp rash rest ring rings rives root said salt self sharp she short si sim simple " +
  "sleep small smoke so split standard steel stone strain strasberg street stump sun sunday to tower tree tuck van wall " +
  "ward wash week weeks wheel wood xi you " +
  // S-455: also operations, so only beside another case (laterNames.ts NAMED_OPERATION).
  "child drain fish hook daily hammer holder post point bone whipple nissen bentall heller kocher fontan kasai ladd mustard nuss swenson duhamel ravitch keller " +
  "behçet möbius waldenström schönlein hürthle sézary sjögren";
export const surnameWords: ReadonlyMap<string, "any" | "given"> = new Map([
  ...SURNAME_WORDS.split(" ").map((w) => [w, "any"] as const),
  ...CASE_WORDS.split(" ").map((w) => [w, "given"] as const),
]);

/** First names that Gas also knows as words, so they are a name only right before a surname, or after one and a comma
 * ("Pia Larson", "LARSON, PIA"). */
const WORD_NAMES = "ed kit les mel peg pia quinton rae rees rod skip uri";
/** The same, for words too common to read as a name in lower case. */
const COMMON_WORD_NAMES =
  "ace aki al alba an autumn brady buck buddy can chance chin chip clay cliff crystal duke norm page rich summer woody constant da diep do early fai free galen gu " +
  "hang he indigo jet jo lar lata link mac major mar marshal mo nash noe peng pip ranger red rue si so stanford " +
  "steel stone storm sun tex thu tia to tong trace trip true tuna wave way wing urs xi yo york";
/** S-427: first names that are a drug or a short form as well: a name only beside another name, after a word for a person or alone
 * before the age ("Remi Quillen", "daughter Remi"), not "TIVA with Remi". */
/** S-427: an operation ("Indiana pouch"), read the same way. */
const CASE_NAMES = "indiana";
const DRUG_NAMES = "remi allegra neo gad arni lyrica humira lada";
export const drugGiven: ReadonlySet<string> = new Set(`${DRUG_NAMES} ${CASE_NAMES}`.split(" "));
export const givenWords: ReadonlyMap<string, "any" | "shown"> = new Map([
  ...WORD_NAMES.split(" ").map((w) => [w, "any"] as const),
  ...`${COMMON_WORD_NAMES} ${DRUG_NAMES}`.split(" ").map((w) => [w, "shown"] as const),
]);
