import { lines } from "./lines";

// Stable keys go into saves. Place codes describe who can know a story.
// A later telling replaces the old entry on the same subject.
export const places = {
  R: "Raven’s Rest",
  B: "Birch Hollow",
  S: "Stone Bay",
  E: "Eagle’s Peak",
  W: "Southwatch",
  A: "Ashwick",
  C: "Crowstone",
  P: "The Crooked Horn",
  K: "Skarvik",
  H: "High Keep",
  D: "Viking camp",
};
export const stories = [];
const village = "RBSEW";
const anywhere = () => true;
// All alternate tellings of one event share its position in the story.
// Keep the original IDs so journal entries from older saves still resolve.
const developments = [
  ["roof", "roof_fixed"],
  ["birds", "birds_seen"],
  ["gold", "gold_seen"],
  ["graves", "graves_seen"],
  ["forge", "forge_done"],
  ["troll", "troll_hurt", "troll_dead"],
  ["tower", "empty", "homecoming"],
];
function topic(key, title, art, where, trust, when, ...takes) {
  const arc = developments.find((keys) => keys.includes(key)) ?? [key];
  for (const [i, take] of takes.entries()) {
    const [voices, script] = typeof take === "string" ? ["", take] : take;
    const turns = script
      .split("|")
      .map((word) => lines[word] ?? { text: word });
    stories.push({
      id: key + i,
      subject: arc[0],
      stage: arc.indexOf(key),
      banter: !title && key !== "woodWarning",
      title,
      art,
      where,
      trust,
      when,
      voices,
      turns,
    });
  }
}

topic(
  "roof",
  "The lost turn",
  "cottage",
  "R",
  0,
  (s) => !s.built,
  ["ff", "w0|m0|w1"],
  "The empty cottage south of Raven’s Rest? Still standing?|Just. The grass has swallowed the turn by the western bend.",
  "The old bed at Rope’s End has a fine view of the stars.|Aye. Straight through the roof.",
  "I lost a wheel where the road bends west.|You found the old cottage track, then. It runs down to the water.",
);
topic(
  "roof_fixed",
  "A fire at Rope’s End",
  "cottage",
  village,
  0,
  (s) => s.built,
  ["fm", "w4|m4"],
  "Someone’s sleeping at Rope’s End again.|Then I’ll leave the good straw dry for them.",
  "A new roof by the water. Did you see?|I heard it. Hammering all through supper.",
);
topic(
  "birds",
  "Two black wings",
  "raven",
  "RE",
  0,
  (s) => !s.has("ravens"),
  ["fm", "w2|m2"],
  "One raven on the gable. Where’s the other?|Wait. They cross over the street, wing to wing.",
  "Huginn at the nets again?|Muninn too. Mind what you say when both are listening.",
);
topic(
  "birds_seen",
  "Odin’s witnesses",
  "raven",
  "RE",
  26,
  (s) => s.has("ravens"),
  "Saw our visitor watching both of Odin’s birds.|I wonder what the birds told him.",
  "One watched the stranger. One watched the sea.|Which one blinked first?",
);
topic(
  "gold",
  "Birch gold",
  "boar",
  "BS",
  50,
  (s) => !s.has("golden"),
  ["fm", "w3|m3"],
  "A patch of sunlight ran between the birches.|Did it leave hoofprints this time?",
  "What shone in the barley at Birch Hollow?|Tusks. And every bristle on its back was gold.",
);
topic(
  "gold_seen",
  "A second witness",
  "boar",
  "B",
  26,
  (s) => s.has("golden"),
  "Someone else saw my golden boar!|Well, I owe you a very good supper.",
);
topic(
  "graves",
  "The woman in black",
  "stones",
  "BSA",
  50,
  (s) => !s.has("stones"),
  ["fm", "w5|m5"],
  "Where does she take those flowers?|To a clearing far from the houses. There’s no cart track to it.",
  "Saw a black dress between the trees.|The mourner. She knows every name at the Still Stones.",
);
topic(
  "graves_seen",
  "Names in the grass",
  "stones",
  "BS",
  70,
  (s) => s.has("stones"),
  "Why keep the grass short around the smallest stones?|She says a short life deserves a long memory.",
);
topic(
  "forge",
  "The smith’s price",
  "forge",
  "RBW",
  0,
  (s) => !s.has("sword"),
  "Why carry bread all the way to Southwatch?|Try asking the smith to work on an empty stomach.",
  "Voxjar put an edge on that old thing?|Iron and a loaf. He didn’t even ask my name.",
  "Hear that ringing south of Birch Hollow?|The Southwatch forge. Best get there before evening.",
);
topic(
  "forge_done",
  "A different ring",
  "forge",
  "BW",
  26,
  (s) => s.has("sword"),
  "Recognise that blade?|I know the sound of our smith’s work.",
);
topic(
  "shield",
  "Splintered oak",
  "shield",
  "RSE",
  26,
  (s) => !s.has("mend"),
  "A split rim and a strap hanging by a thread.|Take it to Stone Bay. Bring iron and bread.",
  "A blue bench by the shore at Stone Bay?|That’s where shields get a second life.",
  "Think he’ll work on my shield?|When the folk at Stone Bay know you better, perhaps.",
);
topic(
  "hide",
  "The stretched hide",
  "shield",
  "RBW",
  26,
  (s) => s.armor < 2,
  "How’d you keep that axe off your ribs?|Good leather. Look for the stretched hide in Birch Hollow.",
  "Who stitched that seam?|The leatherworker in Birch Hollow. See how it bends with me?",
);
topic(
  "mail",
  "A shirt of rings",
  "shield",
  "BW",
  50,
  (s) => s.armor === 2,
  "I heard you wanted mail.|The smith at Southwatch can make the rings. Then it’s back to the leather bench.",
);
topic(
  "silver",
  "The weight of silver",
  "coin",
  village,
  0,
  anywhere,
  "Did that trader take your broken bracelet?|Aye. Silver’s silver once it hits the scales.",
  "Bread’s dear today.|Try again when they know you. Friends pay less.",
  "See the sliver of silver round her neck?|She weighs it out to trade.",
);
topic(
  "trust",
  "Small kindnesses",
  "hearth",
  village,
  0,
  (s) => s.trust <= 25,
  "Nobody will tell the stranger a thing.|Clear the rats out of the grain and tongues might loosen.",
  "You’d trust someone you’ve never met?|I’d trust the one who kept an axe from my door.",
  "Another snake by the barley.|Anyone who clears it out has my thanks.",
);
topic(
  "watch",
  "Pitch on the lid",
  "crate",
  village + "ACD",
  0,
  anywhere,
  "Red marks on that crate. Yours?|Viking stores. The owners might come running.",
  "An axe mark on the lid?|Break that one and you might have company.",
  "That plain crate belongs to the village.|Aye. And the whole village will hear if it breaks.",
);
topic(
  "fish",
  "An empty hook",
  "fish",
  "RBS",
  0,
  (s) => s.fish,
  "Count the fish again.|I did. Someone walked off with supper.",
  "Keep an eye on those racks.|I’d sooner feed a hungry friend than a thief.",
);
topic(
  "crates",
  "Fresh-cut boards",
  "crate",
  village,
  0,
  (s) => s.broken,
  "Another crate in pieces?|There goes the timber I set aside for a bench.",
  "Where’s the builder gone?|Mending the stores. Again.",
);
topic(
  "barley",
  "The long harvest",
  "wheat",
  "RBW",
  26,
  (s) => s.built && !s.has("harvest"),
  "The soil at Rope’s End is good for barley.|Sow it and go about your day. Sleeping won’t hurry a seed.",
  "That garden down by the water?|Give the barley a few hours. It grows even when you’re away.",
);
topic(
  "creel",
  "Overnight catch",
  "fish",
  "RS",
  26,
  (s) => s.built && !s.has("catch"),
  "How do you fish while you’re away?|A wicker creel off the jetty at Rope’s End.",
  "Did you bait the creel?|Aye. I’ll leave it a few hours before I look.",
);
topic(
  "pub",
  "Three at breakfast",
  "cup",
  "BSC",
  26,
  anywhere,
  "Where did those three go at dawn?|The Crooked Horn. Follow the western trail to Crowstone.",
  "Three Vikings and nine empty horns.|And it’s still morning in Crowstone.",
  "You went into the Horn alone?|I watched through the window. Much cheaper.",
);
topic(
  "troll",
  "Teeth in the dark",
  "pine",
  village + "ACPD",
  0,
  (s) => s.troll === 2500,
  ["vv", "g0|v0|g1"],
  "Something snapped a pine north of Crowstone.|Then stay out of the Deepwood till dawn.",
  "Did you hear that howl north of Ashwick?|The last troll. Even the wolves give it room.",
  "I dropped my axe in the Deepwood.|Wait for daylight. An axe is cheap.",
);
topic(
  "troll_hurt",
  "The wounded giant",
  "pine",
  village + "ACPD",
  0,
  (s) => s.troll > 0 && s.troll < 2500,
  ["vv", "g1|v1"],
  "Hear it limping up there?|That wound’s still open. Even after dawn.",
  "Someone drew blood in the Deepwood.|Then someone had the sense to run.",
);
topic(
  "troll_dead",
  "Silence in the pines",
  "pine",
  village + "ACPD",
  0,
  (s) => s.troll === 0,
  "My boy walked through the Deepwood yesterday.|First time in years you’ve let him.",
  "Listen. No howling.|I’d forgotten what wind in the pines sounds like.",
  "What do you do with a head that big?|Find a good strong wall at Rope’s End.",
);
topic(
  "horn",
  "The gods’ share",
  "cup",
  "P",
  0,
  anywhere,
  ["vv", "v2|g2"],
  "You keeping count of my horns?|I’m keeping count of mine. You’ve drunk two of them.",
  "What’s in that horn?|The last good decision I made this morning.",
);
topic(
  "axe",
  "Listen for the horn",
  "shield",
  "ACD",
  0,
  anywhere,
  "Keep that horn close.|One blast and the next patrol will hear.",
  "Who’s watching the road?|I thought you were.",
  "Leave the dice where they fell.|And give you time to turn them over?",
);
topic(
  "relic",
  "Old iron",
  "coin",
  "ACDSB",
  26,
  anywhere,
  "A silver ring under his glove?|The old fighters carry more than axes.",
  "Why check the fallen captain’s belt?|Sometimes an old charm is worth more than his iron.",
);
topic(
  "elder",
  "Beyond the peak",
  "hearth",
  "RES",
  26,
  (s) => !s.introduced,
  "Whose smoke is that below Eagle’s Peak?|An old man’s. East, down by the shore.",
  "A pipe and a fire at Ember Cove.|And the longest silence I’ve ever sat through.",
  "Did the elder speak to you?|He measures a warrior by experience and the troth of the village.",
);
topic(
  "sea",
  "When the oars rest",
  "ship",
  "RES",
  85,
  (s) => s.introduced && s.liv === 0,
  "Is the ferryman back?|Try the east pier at Raven’s Rest around noon or dusk.",
  "No boat again?|Some days he fishes out at sea. He’ll come back.",
);
topic(
  "tower",
  "A voice above the yard",
  "tower",
  "KH",
  0,
  (s) => s.liv === 0,
  ["vv", "v3|g3"],
  "Did you hear that above the stairs?|The girl’s singing. She stops when we change guard.",
  "Who took her basket up to High Keep?|I did. It still smelled of crushed herbs.",
);
topic(
  "drill",
  "The training yards",
  "shield",
  "KH",
  0,
  anywhere,
  "The boys have barely held an axe.|That’s why each gets a veteran. Keep them together.",
  "How many yards on this island?|Five. And a different bruise from every one.",
  "Those recruits look tired.|Wait till the instructors get started.",
);
topic(
  "yard",
  "A gap in the ranks",
  "tower",
  "KH",
  0,
  (s) => s.fallen,
  ["vv", "v4|g4"],
  "Who’s taking the missing man’s place?|Nobody. Close the gap.",
  "Still binding that cut?|A night’s rest won’t mend this.",
);
topic(
  "empty",
  "Footsteps on stone",
  "tower",
  "KH",
  0,
  (s) => s.liv > 0 && s.liv < 3,
  "The singing’s stopped.|Then who’s watching the pier?",
);
topic(
  "homecoming",
  "His fire at the cove",
  "hearth",
  village,
  26,
  (s) => s.liv === 3,
  ["fm", "w6|m6"],
  "Two sets of footprints by the fire.|She came home. He’ll never sit there alone again.",
);
topic(
  "wool",
  "The blue thread",
  "raven",
  village,
  70,
  anywhere,
  "Why bind cut rope in blue wool?|So the next child knows someone remembers Ashwick.",
  "He called our guest the Rope-Cutter.|Ask the elders what they saw before you judge.",
);
topic(
  "name",
  "A name to carry",
  "hearth",
  village,
  85,
  anywhere,
  "My daughter asks why we carry Vox.|Tell her it’s a promise. Then let her see you keep it.",
  "Did your mother ever speak of Ashwick?|Once. Every word cost her. Ask an elder, gently.",
);
topic(
  "promise",
  "A place at the table",
  "hearth",
  village,
  95,
  anywhere,
  "My father laid an extra bowl every winter after Ashwick.|I know. My brother sat there the first night.",
  "Why keep that frayed bit of blue?|My sister tied it. It’s the last knot I have of hers.",
);

// Short domestic exchanges are spoken in the local murmur and never fill the journal.
topic(
  "small",
  "",
  null,
  "R",
  0,
  anywhere,
  "Salt that one first.|I was saving it for you.",
  "Mind the net.|Mind the hole you left in it.",
  "Did you bring the good twine?|I did. You’re standing on it.",
);
topic(
  "smallB",
  "",
  null,
  "B",
  0,
  anywhere,
  "Is that my hen in the barley?|Depends. Is she laying?",
  "You dropped a stitch.|And you dropped a whole fence.",
  "Who tracked mud through the house?|Count the toes. That was your pig.",
);
topic(
  "smallS",
  "",
  null,
  "S",
  0,
  anywhere,
  "Storm coming?|Ask the gulls. They left at dawn.",
  "Pass me the small hammer.|That is the small hammer.",
  "How big was the catch?|Ask me at supper. It’ll be twice as big.",
);
topic(
  "smallE",
  "",
  null,
  "E",
  0,
  anywhere,
  "The sheep got across before you?|The sheep had four feet.",
  "You can see my roof from here.|So can I. It needs patching.",
  "Did you hear the echo?|Aye. First time you’ve agreed with yourself.",
);
topic(
  "smallW",
  "",
  null,
  "W",
  0,
  anywhere,
  "Smells like burning.|That’s your loaf, not my forge.",
  "Still hear that hammer in your sleep?|Only when he misses a beat.",
  "Who took the heels of the loaf?|The one who baked it. Fair enough?",
);
topic(
  "smallC",
  "",
  null,
  "ACPD",
  0,
  anywhere,
  "I won that throw.|You haven’t let go of the dice yet.",
  "You owe me a horn.|I owe you half. You spilled the rest.",
  "Was that thunder?|No. He’s asleep again.",
);
topic(
  "smallK",
  "",
  null,
  "KH",
  0,
  anywhere,
  "Left foot forward!|That is my left foot.",
  "Whose turn is it to fetch water?|The one who asks first.",
  "How many more swings?|Till the axe gets tired.",
);
// A short safety reminder, distinct from the one-time troll discoveries.
topic(
  "woodWarning",
  "",
  null,
  village + "ACPD",
  0,
  (s) => s.troll > 0 && (s.hour >= 16 || s.hour < 6),
  "Taking the short way through the trees?|With that troll out after dusk? I’ll stick to the road.",
);
export const byId = new Map(stories.map((s) => [s.id, s]));
