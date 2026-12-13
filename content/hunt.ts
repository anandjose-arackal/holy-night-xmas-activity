// Bible Treasure Hunt questions. SERVER ONLY: this file holds the answers and the hidden clues.
// Only app/api/hunt reads it (lib/hunt.test.ts fails if a screen imports it).
// DRAFT Malayalam — needs native review, like content/missions.ts.

type T = { ml: string; en: string };
export type HuntQuestion = {
  text: T;
  options: [T, T, T, T];
  /** Index into options. */
  answer: number;
  /** Five clues, from a gentle hint to a near giveaway. The first is open from the start. */
  clues: [T, T, T, T, T];
  /** English reference, as lib/bibleStep.ts parseRef reads it, for the Bible reader link. */
  ref: string;
  explain: T;
};
/** Question i opens on campaign day `day + i`; the hunt closes after day `close`. */
export type Hunt = { id: string; day: number; close: number; title: T; questions: HuntQuestion[] };

// One question a day, Monday 14 to Sunday 20 December 2026 (campaign days 16-22), then it closes.
export const HUNTS: Hunt[] = [
  {
    id: "bethlehem",
    day: 16,
    close: 22,
    title: { ml: "ബെത്‌ലെഹെമിലേക്കുള്ള യാത്ര", en: "The Road to Bethlehem" },
    questions: [
      {
        text: {
          ml: "വരാനിരിക്കുന്ന ശിശുവിന് ഏശയ്യാ നാലു പേരുകൾ നൽകി. ഇവയിൽ ഏതാണ് അക്കൂട്ടത്തിൽ ഇല്ലാത്തത്?",
          en: "Isaiah gave the coming Child four names. Which of these is NOT one of them?",
        },
        options: [
          { ml: "വിസ്മയനീയനായ ഉപദേഷ്ടാവ്", en: "Wonderful Counsellor" },
          { ml: "ശക്തനായ ദൈവം", en: "Mighty God" },
          { ml: "ദൈവത്തിന്റെ കുഞ്ഞാട്", en: "Lamb of God" },
          { ml: "സമാധാനത്തിന്റെ രാജാവ്", en: "Prince of Peace" },
        ],
        answer: 2,
        clues: [
          { ml: "നാലു പേരുകളും ഏശയ്യായുടെ ഒരേ വാക്യത്തിലാണ്.", en: "All four names come from one verse of Isaiah." },
          { ml: "ആ വാക്യത്തിൽ “ആധിപത്യം അവന്റെ ചുമലിലായിരിക്കും” എന്നുമുണ്ട്.", en: "The same verse says “the government will be upon his shoulder”." },
          { ml: "നാലാമത്തെ യഥാർത്ഥ പേര് “നിത്യനായ പിതാവ്” ആണ്.", en: "The fourth real name is “Everlasting Father”." },
          { ml: "ഇല്ലാത്ത പേര് പിന്നീട് ജോർദാൻ തീരത്ത് സ്നാപകയോഹന്നാൻ പറഞ്ഞു.", en: "The missing name was said later by John the Baptist at the Jordan." },
          { ml: "അത് ബലിയർപ്പിക്കപ്പെടുന്ന ഒരു മൃഗത്തിന്റെ പേരാണ്.", en: "It is the name of an animal offered in sacrifice." },
        ],
        ref: "Isaiah 9:6",
        explain: {
          ml: "ഏശയ്യാ 9:6: വിസ്മയനീയനായ ഉപദേഷ്ടാവ്, ശക്തനായ ദൈവം, നിത്യനായ പിതാവ്, സമാധാനത്തിന്റെ രാജാവ്. “ദൈവത്തിന്റെ കുഞ്ഞാട്” എന്നു വിളിച്ചത് സ്നാപകയോഹന്നാനാണ് (യോഹന്നാൻ 1:29).",
          en: "Isaiah 9:6: Wonderful Counsellor, Mighty God, Everlasting Father, Prince of Peace. “Lamb of God” was John the Baptist's name for him (John 1:29).",
        },
      },
      {
        text: {
          ml: "ഇസ്രായേലിനെ ശപിക്കാൻ കൂലിക്കെടുത്ത ഒരു പ്രവാചകൻ, ശാപത്തിനു പകരം യാക്കോബിൽനിന്ന് ഉദിക്കുന്ന ഒന്നിനെ കണ്ടു. അവൻ എന്താണ് കണ്ടത്?",
          en: "A prophet hired to curse Israel saw, instead, something rising out of Jacob. What did he see?",
        },
        options: [
          { ml: "ഒരു സിംഹം", en: "A lion" },
          { ml: "ഒരു നക്ഷത്രം", en: "A star" },
          { ml: "ഒരു മേഘസ്തംഭം", en: "A pillar of cloud" },
          { ml: "ഒരു മുന്തിരിച്ചെടി", en: "A vine" },
        ],
        answer: 1,
        clues: [
          { ml: "മൊവാബിലെ രാജാവാണ് അവനെ കൂലിക്കെടുത്തത്.", en: "A king of Moab hired him." },
          { ml: "വഴിയിൽവച്ച് അവന്റെ കഴുത അവനോടു സംസാരിച്ചു.", en: "On the road, his donkey spoke to him." },
          { ml: "ശപിക്കുന്നതിനു പകരം അവൻ മൂന്നുതവണ ഇസ്രായേലിനെ അനുഗ്രഹിച്ചു.", en: "Instead of cursing, he blessed Israel three times." },
          { ml: "“ഞാൻ അവനെ കാണുന്നു, എന്നാൽ ഇപ്പോഴല്ല; ഞാൻ അവനെ ദർശിക്കുന്നു, എന്നാൽ അടുത്തല്ല.”", en: "“I see him, but not now; I behold him, but not near.”" },
          { ml: "ജ്ഞാനികൾ പിന്തുടർന്നത് ഇതുപോലൊന്നിനെയാണ്.", en: "The wise men followed one of these." },
        ],
        ref: "Numbers 24:17",
        explain: {
          ml: "ബാലാം പ്രവചിച്ചു: “യാക്കോബിൽനിന്ന് ഒരു നക്ഷത്രം ഉദിക്കും.” ഇസ്രായേലിന്റെ രാജാവായ മിശിഹായെ സഭ ഇതിൽ കാണുന്നു.",
          en: "Balaam foretold: “A star shall come out of Jacob.” The Church sees in it the Messiah, Israel's king.",
        },
      },
      {
        text: {
          ml: "700 വർഷം മുമ്പേ, മിശിഹാ ജനിക്കുന്ന പട്ടണത്തിന്റെ പേരുതന്നെ പറഞ്ഞ പ്രവാചകൻ ആര്?",
          en: "Which prophet named the very town of the Messiah's birth, 700 years early?",
        },
        options: [
          { ml: "ഏശയ്യാ", en: "Isaiah" },
          { ml: "ഹോസിയാ", en: "Hosea" },
          { ml: "മിക്കാ", en: "Micah" },
          { ml: "ആമോസ്", en: "Amos" },
        ],
        answer: 2,
        clues: [
          { ml: "ഏശയ്യായുടെ കാലത്തു ജീവിച്ച, മോറെഷെത്തിൽനിന്നുള്ള ഒരു ഗ്രാമീണ പ്രവാചകൻ.", en: "A country prophet from Moresheth, in the time of Isaiah." },
          { ml: "“നീതി പ്രവർത്തിക്കുക, കരുണ സ്നേഹിക്കുക, ദൈവത്തിന്റെ മുമ്പിൽ വിനയത്തോടെ നടക്കുക” എന്ന് അദ്ദേഹം എഴുതി.", en: "He wrote: “Do justice, love mercy, walk humbly with your God.”" },
          { ml: "ഹേറോദേസ് ചോദിച്ചപ്പോൾ പുരോഹിതപ്രമുഖന്മാർ അദ്ദേഹത്തിന്റെ വാക്കുകൾ ഉദ്ധരിച്ചു.", en: "The chief priests quoted him when Herod asked where the Messiah would be born." },
          { ml: "“ബേത്‌ലെഹെം-എഫ്രാത്താ, യൂദാഭവനങ്ങളിൽ നീ ചെറുതാണെങ്കിലും...”", en: "“Bethlehem Ephrathah, though you are small among the clans of Judah...”" },
          { ml: "ബൈബിളിൽ അദ്ദേഹത്തിന്റെ പുസ്തകം യോനായുടെ തൊട്ടുപിന്നാലെയാണ്.", en: "His book comes right after Jonah." },
        ],
        ref: "Micah 5:2",
        explain: {
          ml: "മിക്കാ 5:2: ഇസ്രായേലിനെ ഭരിക്കേണ്ടവൻ ബേത്‌ലെഹെമിൽനിന്നു പുറപ്പെടും; അവൻ യുഗങ്ങൾക്കു മുമ്പേ ഉള്ളവനാണ്.",
          en: "Micah 5:2: the ruler of Israel will come from Bethlehem, one whose origin is from of old.",
        },
      },
      {
        text: {
          ml: "ഗബ്രിയേൽ ദൂതൻ സഖറിയായ്ക്കു പ്രത്യക്ഷപ്പെട്ടപ്പോൾ ദൂതൻ എവിടെയാണ് നിന്നിരുന്നത്?",
          en: "When the angel Gabriel appeared to Zechariah, where was the angel standing?",
        },
        options: [
          { ml: "അതിവിശുദ്ധസ്ഥലത്ത്", en: "In the Holy of Holies" },
          { ml: "ധൂപപീഠത്തിന്റെ വലത്തുവശത്ത്", en: "At the right side of the altar of incense" },
          { ml: "ദഹനബലിപീഠത്തിനരികെ", en: "Beside the altar of burnt offering" },
          { ml: "ദേവാലയത്തിന്റെ സുന്ദരകവാടത്തിൽ", en: "At the Beautiful Gate of the Temple" },
        ],
        answer: 1,
        clues: [
          { ml: "ജീവിതത്തിൽ ഒരിക്കൽ മാത്രം കിട്ടാവുന്ന ഒരു ശുശ്രൂഷയ്ക്കായി സഖറിയായ്ക്ക് കുറിവീണു.", en: "Zechariah had been chosen by lot for a once-in-a-lifetime duty." },
          { ml: "ആ സമയം ജനം മുഴുവൻ പുറത്തു പ്രാർത്ഥിക്കുകയായിരുന്നു.", en: "At that hour all the people were praying outside." },
          { ml: "അത് വിശുദ്ധസ്ഥലത്തിനുള്ളിലായിരുന്നു, എന്നാൽ ഏറ്റവും ഉള്ളിലെ മുറിയിലല്ല.", en: "It was inside the sanctuary, but not the innermost room." },
          { ml: "അവിടെനിന്ന് ഉയരുന്ന പുക, ദൈവത്തിലേക്ക് ഉയരുന്ന പ്രാർത്ഥനയുടെ അടയാളമാണ്.", en: "Smoke rose from there, a sign of prayer rising to God." },
          { ml: "ദൂതൻ അതിന്റെ വലതുഭാഗത്തു നിന്നു.", en: "The angel stood on its right side." },
        ],
        ref: "Luke 1:8-11",
        explain: {
          ml: "ധൂപം സമർപ്പിക്കാൻ കുറിവീണ സഖറിയായ്ക്ക്, കർത്താവിന്റെ ദൂതൻ ധൂപപീഠത്തിന്റെ വലത്തുവശത്തു നിൽക്കുന്നതായി പ്രത്യക്ഷപ്പെട്ടു.",
          en: "Chosen by lot to offer incense, Zechariah saw the angel of the Lord standing at the right side of the altar of incense.",
        },
      },
      {
        text: {
          ml: "നാവ് അഴിഞ്ഞപ്പോൾ സഖറിയാ ഒരു ഗീതം പാടി. അതിൽ, ഉയരത്തിൽനിന്ന് നമ്മെ സന്ദർശിക്കുന്ന പ്രകാശത്തെ എന്തു വിളിക്കുന്നു?",
          en: "When his tongue was freed, Zechariah sang a song. In it, what is the light that visits us from on high called?",
        },
        options: [
          { ml: "പ്രഭാതനക്ഷത്രം", en: "The morning star" },
          { ml: "ഉദയരശ്മി", en: "The dawn" },
          { ml: "അഗ്നിസ്തംഭം", en: "The pillar of fire" },
          { ml: "ദാവീദിന്റെ വിളക്ക്", en: "The lamp of David" },
        ],
        answer: 1,
        clues: [
          { ml: "ഗീതം തുടങ്ങുന്നത്: “ഇസ്രായേലിന്റെ ദൈവമായ കർത്താവ് വാഴ്ത്തപ്പെട്ടവൻ.”", en: "The song begins: “Blessed be the Lord, the God of Israel.”" },
          { ml: "ഗീതത്തിൽ സഖറിയാ തന്റെ കുഞ്ഞിനെ “അത്യുന്നതന്റെ പ്രവാചകൻ” എന്നു വിളിക്കുന്നു.", en: "In it Zechariah calls his own baby “prophet of the Most High”." },
          { ml: "ഇത് ദൈവത്തിന്റെ കാരുണ്യാതിരേകത്തിൽനിന്നു വരുന്നു.", en: "It comes from the tender mercy of our God." },
          { ml: "ഇത് ഇരുളിലും മരണത്തിന്റെ നിഴലിലും ഇരിക്കുന്നവർക്കു പ്രകാശം വീശുന്നു.", en: "It shines on those who sit in darkness and the shadow of death." },
          { ml: "ഒരു പുതിയ ദിവസത്തിന്റെ ആദ്യ വെളിച്ചം.", en: "The first light of a new day." },
        ],
        ref: "Luke 1:78-79",
        explain: {
          ml: "സഖറിയായുടെ ഗീതം (ലൂക്കാ 1:68-79) യേശുവിനെ “ഉയരത്തിൽനിന്നുള്ള ഉദയരശ്മി” എന്നു വിളിക്കുന്നു. സഭ എല്ലാ പ്രഭാതത്തിലും ഇതു പ്രാർത്ഥിക്കുന്നു.",
          en: "Zechariah's song (Luke 1:68-79) calls Jesus “the dawn from on high”. The Church prays it every morning.",
        },
      },
      {
        text: {
          ml: "മൂന്നു സമ്മാനങ്ങൾ, മൂന്ന് അർത്ഥങ്ങൾ. ഇവയിൽ ഏതാണ് യേശുവിന്റെ മരണത്തിലേക്കു വിരൽചൂണ്ടുന്നത്?",
          en: "Three gifts, three meanings. Which one points to Jesus' death?",
        },
        options: [
          { ml: "സ്വർണം", en: "Gold" },
          { ml: "കുന്തുരുക്കം", en: "Frankincense" },
          { ml: "മീറ", en: "Myrrh" },
          { ml: "കുഞ്ഞാട്", en: "A lamb" },
        ],
        answer: 2,
        clues: [
          { ml: "ഒരു സമ്മാനം രാജാവിനുള്ളത്, ഒന്ന് ദൈവത്തിനുള്ളത്, ഒന്ന് മരിക്കാനുള്ളവനുള്ളത്.", en: "One gift is for a king, one for God, one for someone who will die." },
          { ml: "മുള്ളുള്ള ഒരു മരത്തിൽനിന്നുള്ള കയ്പുള്ള പശയാണിത്.", en: "It is a bitter resin from a thorny tree." },
          { ml: "മൃതദേഹം അടക്കം ചെയ്യാൻ ഒരുക്കാൻ ഇത് ഉപയോഗിച്ചിരുന്നു.", en: "It was used to prepare bodies for burial." },
          { ml: "കുരിശിൽ യേശുവിന് ഇതു കലർത്തിയ വീഞ്ഞ് നൽകി.", en: "At the cross Jesus was offered wine mixed with it." },
          { ml: "നിക്കോദേമോസ് ഇതും ചെന്നിനായകവും ചേർത്ത് നൂറു റാത്തൽ കൊണ്ടുവന്നു.", en: "Nicodemus brought about a hundred pounds of it, mixed with aloes." },
        ],
        ref: "Matthew 2:11",
        explain: {
          ml: "സ്വർണം രാജാവിനെയും കുന്തുരുക്കം ദൈവത്തെയും മീറ അവന്റെ മരണത്തെയും സൂചിപ്പിക്കുന്നു എന്നു സഭാപിതാക്കന്മാർ പഠിപ്പിച്ചു.",
          en: "The Church Fathers taught that gold honours a king, frankincense honours God, and myrrh foretells his death.",
        },
      },
      {
        text: {
          ml: "മത്തായിയുടെ വംശാവലിയിൽ, മറിയത്തിനു മുമ്പ് നാലു സ്ത്രീകളെക്കുറിച്ചു മാത്രം പറയുന്നു. ഇവരിൽ ആരാണ് അക്കൂട്ടത്തിൽ ഇല്ലാത്തത്?",
          en: "Before Mary, Matthew's family tree of Jesus mentions only four women. Which of these is NOT among them?",
        },
        options: [
          { ml: "താമാർ", en: "Tamar" },
          { ml: "റാഹാബ്", en: "Rahab" },
          { ml: "റൂത്ത്", en: "Ruth" },
          { ml: "സാറാ", en: "Sarah" },
        ],
        answer: 3,
        clues: [
          { ml: "പട്ടികയിലെ ഓരോ സ്ത്രീക്കും അസാധാരണമായ ഒരു കഥയുണ്ട്.", en: "Each woman on the list has a surprising story." },
          { ml: "ഒരാൾ മൊവാബിൽനിന്നുള്ള ഒരു വിദേശിയായിരുന്നു; അവൾ വയലിൽ കതിർ പെറുക്കി.", en: "One was a foreigner from Moab who gleaned grain in a field." },
          { ml: "ഒരാൾ ജറീക്കോയിൽ രണ്ടു ചാരന്മാരെ തന്റെ പുരമുകളിൽ ഒളിപ്പിച്ചു.", en: "One hid two spies on her roof in Jericho." },
          { ml: "നാലാമത്തെയാളെ പേരു പറയാതെ “ഊറിയായുടെ ഭാര്യ” എന്നു മാത്രം വിളിക്കുന്നു.", en: "The fourth is not named, only called “the wife of Uriah”." },
          { ml: "ഉത്തരം: വാർധക്യത്തിൽ മകനുണ്ടാകുമെന്നു കേട്ടപ്പോൾ ചിരിച്ചവൾ.", en: "The answer laughed when told she would have a son in her old age." },
        ],
        ref: "Matthew 1:3-6",
        explain: {
          ml: "താമാർ, റാഹാബ്, റൂത്ത്, ഊറിയായുടെ ഭാര്യ: വിദേശികളെയും പാപികളെയും ഉൾപ്പെടുത്തി, യേശു എല്ലാവരുടെയും രക്ഷകനാണെന്ന് മത്തായി കാണിക്കുന്നു. അബ്രാഹത്തിന്റെ ഭാര്യ സാറാ ഈ പട്ടികയിലില്ല.",
          en: "Tamar, Rahab, Ruth and the wife of Uriah: foreigners and sinners among them, Matthew shows Jesus is Saviour of all. Sarah, Abraham's wife, is not on the list.",
        },
      },
    ],
  },
];

export const huntById = (id: string) => HUNTS.find((h) => h.id === id);
/** The challenge running on `day` (opened and not yet closed). */
export const huntFor = (day: number) => HUNTS.find((h) => h.day <= day && day <= h.close);
