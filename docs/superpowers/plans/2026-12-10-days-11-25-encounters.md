# Holy Night — Days 11–25 Encounter Plan (content only, no code)

## Context
Days 1–10 are live as task-style missions. The brief asks for encounters with Jesus that start from real life, not a checklist.
Scope: shown days 11–25 (11–25 Dec). Content only.
Mapping: shown Day N = internal day N+2 (`content/missions.ts`, `content/readings.ts` GOSPEL, `lib/village/layout.ts` REWARDS).

User decisions:
- Keep the daily Gospel reading + quiz exactly as the current system (`GOSPEL` in `content/readings.ts`). Each day's encounter is built on that Gospel.
- Each day's task connects to that day's existing gift (village treasure + tree ornament from `REWARDS`).
- Day 20: invite children to attend Holy Qurbana every day up to the 25th and receive Holy Communion. This ties to the existing Mass streak gifts (`MASS_GIFTS`).

Phases: Meet Jesus 11–14 · Build a Relationship 15–19 · Welcome Christ 20–25.

## Day list (Gospel and gifts unchanged; life situation, task and gift meaning are new)

| Day | Gospel (existing) | Life situation | Task (`task` text) | Gift → connection |
|---|---|---|---|---|
| 11 | Luke 1:46-56 Magnificat | Feeling unnoticed | Notice one person who often gets overlooked. Say their name and hello. | Shepherd + Snowflake: God looked on Mary's lowliness and chose ordinary shepherds first. No two snowflakes are alike. |
| 12 | Luke 11:33-36 Lamp of the body | Screens fill our eyes | Keep your phone away for one hour. Look at the faces at home instead. | Young Shepherd + Warm lights: what we look at fills us with light or darkness. |
| 13 | Luke 1:57-66 Birth of John | Gratitude | Be a gratitude detective: spot three good things you did not make yourself. Thank one person who "carries" you. | Camel + Shepherd ornament: the camel carried the wise men. Thank those who carry you. |
| 14 | Luke 6:43-45 Good tree, good fruit | Angry words / friendship | Say only kind words today. When angry, pause and pray before you speak. | King Melchior + Wooden decoration: a good tree gives good fruit, and a good heart gives good words. |
| 15 | Matthew 3:1-6 Repent, the Kingdom is near | "I don't know how to pray" | Before sleep, tell Jesus one thing about your day in your own words. | Flock Sheep + Silver star: the sheep know the Shepherd's voice, and prayer is turning towards him. |
| 16 | Luke 16:10-13 Faithful in small things | Exam pressure / fear of failure | Do one small thing faithfully. Write one worry, leave it at your prayer corner and say "Jesus, I give this to you." | Little Lamb + Ruby bauble: small and faithful is enough for God. |
| 17 | Luke 1:67-79 Benedictus | Broken peace | One small step towards peace with someone, or pray their name. Only where safe. | King Caspar + Sheep ornament: "guide our feet into the way of peace". Caspar travelled far, and peace is a journey. |
| 18 | Mark 1:1-8 "One more powerful than I" | Social media comparison | Compliment someone on something that is not looks or marks. Skip reels that make you compare yourself with others today. | King Balthazar + Silver bell: John did not need to be the star. Balthazar knelt with joy. |
| 19 | John 3:31-36 The Father loves the Son | Loneliness of others | With family, call, visit or send a card to someone who is alone. | Gold + Angel ornament: give your best gift. An angel brings good news. |
| 20 | Matthew 1:18-24 Emmanuel, God with us | "Church is boring" | Try to attend Holy Qurbana every day from today to Christmas. Receive Jesus in Holy Communion (after First Communion; otherwise a spiritual communion). | Frankincense + Blue ribbon: incense rises like prayer at Qurbana. Emmanuel is still with us there. Also earns Mass-streak gifts. |
| 21 | John 1:1-5 Light shines in darkness | Guilt / "I messed up" | A quiet look-back with 5 questions (nothing saved). Find a Confession time before Christmas. Keep going to Qurbana. | Myrrh + Gold ribbon: Jesus gave his life for us, so no darkness is stronger than his light. |
| 22 | John 1:6-13 Power to become children of God | Bringing others | Invite one friend or family member to Christmas Qurbana. Keep going to Qurbana. | Star of Bethlehem + Golden star: a star leads others to Jesus. |
| 23 | John 1:43-51 "Come and see" (Nathanael) | Doubts | Ask one real question about God to a parent, priest or catechism teacher. Doubts are welcome. | Saint Joseph + Dove: Nathanael doubted, Joseph doubted, and both trusted. The dove is the Spirit's peace. |
| 24 | Matthew 5:17-20 The promise fulfilled | Family | Ask a parent "What was Christmas like when you were small?" Listen. Help prepare the crib. Go for night Qurbana. | Mother Mary + Tree topper: Mary's yes fulfilled God's promise. God came into a family. |
| 25 | Luke 2:1-20 The birth of Jesus | "Is Jesus real for me?" | Christmas Qurbana: receive Jesus. Wish everyone a blessed Christmas. Optionally say quietly, "Jesus, you can have room in my life." | Baby Jesus + Celebration: Emmanuel arrives; the whole village celebrates. |

## Day 20 extra
- Gift links use only rewards not yet reached (internal days 13–27). No reference to gifts of days 1–10 or streak gifts a child may already hold.
- Mass streak: only mention the next streak gift a child can still earn, never the reason to go.
- Day 20 is also when catch-up closes (`CATCH_UP_CLOSES`). Mention once that from now on only today's day is open.
- Days 21–25 tasks repeat "keep going to Qurbana" as a gentle line.

## Same every day
Hook (one line) → Gospel reading + quiz (current system) → task → optional private one-tap reflection (device only, skippable, "I'm not sure" allowed) → gift + one-line meaning.
XP is unchanged and never depends on the reflection answer. No photo proof.

## Files touched when coded later
`content/missions.ts` (internal days 13–27: `reflection`, `task`, `prayer`; EN + ML), and possibly `desc` lines in `lib/village/layout.ts` for gift meanings. GOSPEL and REWARDS stay unchanged.

## Verification
A priest or the CML team checks the EN + ML text. Preview each day with `NEXT_PUBLIC_FAKE_DATE=2026-12-11` … `2026-12-25`.

## Malayalam tasks (draft, pending priest review)

| Day | Task (`task`, ml) |
|---|---|
| 11 | ആരും അധികം ശ്രദ്ധിക്കാത്ത ഒരാളെ ഇന്ന് കണ്ടെത്തുക. അവരുടെ പേര് വിളിച്ച് സ്നേഹത്തോടെ ഹലോ പറയുക. |
| 12 | ഒരു മണിക്കൂർ മൊബൈൽ മാറ്റിവയ്ക്കുക. ആ സമയം വീട്ടിലുള്ളവരുടെ മുഖത്തേക്ക് നോക്കി അവരോടൊപ്പം ആയിരിക്കുക. |
| 13 | നിങ്ങൾ ഉണ്ടാക്കാത്ത മൂന്ന് നല്ല കാര്യങ്ങൾ ഇന്ന് കണ്ടെത്തുക. നിങ്ങളെ "ചുമക്കുന്ന", അതായത് താങ്ങായി നിൽക്കുന്ന ഒരാളോട് നേരിട്ട് നന്ദി പറയുക. |
| 14 | ഇന്ന് നല്ല വാക്കുകൾ മാത്രം പറയുക. ദേഷ്യം വരുമ്പോൾ സംസാരിക്കുന്നതിനു മുമ്പ് ഒന്ന് നിർത്തി ഈശോയോട് പ്രാർത്ഥിക്കുക. |
| 15 | ഉറങ്ങുന്നതിനു മുമ്പ്, ഇന്നത്തെ ദിവസത്തെ ഒരു കാര്യം സ്വന്തം വാക്കുകളിൽ ഈശോയോട് പറയുക. |
| 16 | ഒരു ചെറിയ ജോലി ഇന്ന് നന്നായി ചെയ്യുക. ഒരു പേടിയോ വിഷമമോ കടലാസിൽ എഴുതി പ്രാർത്ഥനാസ്ഥലത്ത് വയ്ക്കുക. എന്നിട്ട് പറയുക: "ഈശോയേ, ഇത് ഞാൻ അങ്ങേക്ക് തരുന്നു." |
| 17 | പിണക്കമുള്ള ഒരാളുമായി സമാധാനത്തിലേക്ക് ഒരു ചെറിയ ചുവടുവയ്ക്കുക, അല്ലെങ്കിൽ അവരുടെ പേരുചൊല്ലി പ്രാർത്ഥിക്കുക. സുരക്ഷിതമാണെങ്കിൽ മാത്രം നേരിട്ട് ചെയ്യുക. |
| 18 | രൂപത്തെയോ മാർക്കിനെയോ കുറിച്ചല്ലാതെ, ഒരാളുടെ നന്മയെ പ്രശംസിക്കുക. മറ്റുള്ളവരുമായി താരതമ്യം ചെയ്യാൻ തോന്നിപ്പിക്കുന്ന റീലുകൾ ഇന്ന് ഒഴിവാക്കുക. |
| 19 | കുടുംബത്തോടൊപ്പം, ഒറ്റയ്ക്കായിരിക്കുന്ന ഒരാളെ വിളിക്കുകയോ സന്ദർശിക്കുകയോ അവർക്ക് ഒരു കാർഡ് അയയ്ക്കുകയോ ചെയ്യുക. |
| 20 | ഇന്നുമുതൽ ക്രിസ്മസ് വരെ എല്ലാ ദിവസവും വിശുദ്ധ കുർബാനയിൽ പങ്കെടുക്കാൻ ശ്രമിക്കുക. വിശുദ്ധ കുർബാന സ്വീകരിച്ച് ഈശോയെ ഹൃദയത്തിൽ സ്വീകരിക്കുക. ആദ്യകുർബാന സ്വീകരിച്ചിട്ടില്ലാത്തവർ ആത്മീയമായി ഈശോയെ സ്വീകരിക്കുക. |
| 21 | അഞ്ച് ചെറിയ ചോദ്യങ്ങളിലൂടെ ഹൃദയത്തിൽ ശാന്തമായി ഒന്ന് തിരിഞ്ഞുനോക്കുക. ഒന്നും സേവ് ചെയ്യപ്പെടുന്നില്ല. ക്രിസ്മസിനു മുമ്പ് ഇടവകയിൽ കുമ്പസാരം എപ്പോഴാണെന്ന് കണ്ടുപിടിക്കുക. വിശുദ്ധ കുർബാനയിൽ പങ്കെടുക്കുന്നത് തുടരുക. |
| 22 | ക്രിസ്മസ് കുർബാനയ്ക്ക് ഒരു കൂട്ടുകാരനെയോ കുടുംബാംഗത്തെയോ ക്ഷണിക്കുക. വിശുദ്ധ കുർബാനയിൽ പങ്കെടുക്കുന്നത് തുടരുക. |
| 23 | ദൈവത്തെക്കുറിച്ചുള്ള നിങ്ങളുടെ ഒരു ചോദ്യം അപ്പച്ചനോടോ അമ്മയോടോ അച്ചനോടോ മതബോധന അധ്യാപകരോടോ ചോദിക്കുക. സംശയങ്ങൾ ചോദിക്കുന്നത് തെറ്റല്ല. |
| 24 | "അപ്പച്ചന്റെയും അമ്മയുടെയും ചെറുപ്പത്തിലെ ക്രിസ്മസ് എങ്ങനെയായിരുന്നു?" എന്ന് ചോദിച്ച് ശ്രദ്ധയോടെ കേൾക്കുക. പുൽക്കൂട് ഒരുക്കാൻ സഹായിക്കുക. രാത്രി കുർബാനയിൽ പങ്കെടുക്കുക. |
| 25 | ക്രിസ്മസ് കുർബാനയിൽ പങ്കെടുത്ത് ഈശോയെ സ്വീകരിക്കുക. വീട്ടിലുള്ള എല്ലാവർക്കും ക്രിസ്മസ് ആശംസകൾ നേരുക. ആഗ്രഹമുണ്ടെങ്കിൽ ഹൃദയത്തിൽ പറയുക: "ഈശോയേ, എന്റെ ജീവിതത്തിൽ അങ്ങേക്ക് ഇടമുണ്ട്." |
