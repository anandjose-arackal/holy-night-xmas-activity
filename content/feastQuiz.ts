// St. Nicholas feast quiz (6 December): six simple Christmas questions, three options each.
// DRAFT: the Malayalam needs the same review as the rest of the content.
// `answer` is the index of the right option. Scoring is mirrored in SQL 024 record_feast_quiz (0-210, steps of 10).

import type { Lang } from "./missions.ts";

type Q = { q: string; options: [string, string, string] };
export type FeastQuestion = { answer: 0 | 1 | 2 } & Record<Lang, Q>;

export const FEAST_DATE = "12-06";

export const FEAST_QUIZ: FeastQuestion[] = [
  {
    answer: 2,
    en: { q: "Which emperor ordered the count of people that took Joseph and Mary to Bethlehem?", options: ["King Herod", "Nero", "Caesar Augustus"] },
    ml: { q: "യൗസേപ്പിനെയും മറിയത്തെയും ബേത്‌ലെഹേമിലേക്ക് പോകാൻ ഇടയാക്കിയ പേരെഴുത്തിന് കല്പന നൽകിയ ചക്രവർത്തി ആരാണ്?", options: ["ഹേറോദേസ് രാജാവ്", "നീറോ", "അഗസ്റ്റസ് സീസർ"] },
  },
  {
    answer: 0,
    en: { q: "Who told Mary that she would be the mother of Jesus?", options: ["The angel Gabriel", "Joseph", "A shepherd"] },
    ml: { q: "യേശുവിന്റെ അമ്മയാകുമെന്ന് മറിയത്തോട് പറഞ്ഞത് ആരാണ്?", options: ["ഗബ്രിയേൽ മാലാഖ", "യൗസേപ്പ്", "ഒരു ആട്ടിടയൻ"] },
  },
  {
    answer: 1,
    en: { q: "In which town did St. Francis of Assisi set up the first Christmas crib?", options: ["Assisi", "Greccio", "Rome"] },
    ml: { q: "അസ്സീസിയിലെ വിശുദ്ധ ഫ്രാൻസിസ് ആദ്യത്തെ പുൽക്കൂട് ഒരുക്കിയത് ഏത് പട്ടണത്തിലാണ്?", options: ["അസ്സീസി", "ഗ്രേച്ചിയോ", "റോം"] },
  },
  {
    answer: 0,
    en: { q: "Who heard the good news from the angels on the first Christmas night?", options: ["Shepherds", "Kings", "Fishermen"] },
    ml: { q: "ആദ്യത്തെ ക്രിസ്മസ് രാത്രിയിൽ മാലാഖമാരിൽ നിന്ന് സന്തോഷവാർത്ത കേട്ടത് ആരാണ്?", options: ["ആട്ടിടയന്മാർ", "രാജാക്കന്മാർ", "മീൻപിടുത്തക്കാർ"] },
  },
  {
    answer: 1,
    en: { q: "What did St. Nicholas secretly throw in through a window to help three poor sisters?", options: ["Loaves of bread", "Bags of gold", "Candles"] },
    ml: { q: "മൂന്ന് പാവപ്പെട്ട സഹോദരിമാരെ സഹായിക്കാൻ വിശുദ്ധ നിക്കോളാസ് രഹസ്യമായി ജനലിലൂടെ ഇട്ടുകൊടുത്തത് എന്താണ്?", options: ["അപ്പം", "സ്വർണ്ണക്കിഴികൾ", "മെഴുകുതിരികൾ"] },
  },
  {
    answer: 0,
    en: { q: "Which bishop's kindness inspired the story of Santa Claus?", options: ["St. Nicholas of Myra", "St. Ambrose of Milan", "St. Augustine of Hippo"] },
    ml: { q: "ഏത് മെത്രാന്റെ നന്മയാണ് സാന്താക്ലോസിന്റെ കഥയ്ക്ക് പ്രചോദനമായത്?", options: ["മീറയിലെ വിശുദ്ധ നിക്കോളാസ്", "മിലാനിലെ വിശുദ്ധ അംബ്രോസ്", "ഹിപ്പോയിലെ വിശുദ്ധ അഗസ്റ്റിൻ"] },
  },
];

/** XP for each answer in order: a run of right answers pays 10, 20, 30 ...; a wrong one pays 0 and resets the run. */
export function streakXp(right: boolean[]): number[] {
  let run = 0;
  return right.map((ok) => (ok ? ++run * 10 : (run = 0)));
}
