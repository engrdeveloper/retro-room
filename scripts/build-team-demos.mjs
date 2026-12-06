import { writeFileSync } from "node:fs";

const demos = [
  {
    id: "c1000000-0000-4000-8000-000000000001",
    type: "restaurant",
    name: "North & Rye",
    facilitator: "Rosa Nguyen",
    people: ["Rosa Nguyen", "Eli Brooks", "Samira Cole"],
    anon: "Samira Cole",
    join: "demo-join-northrye",
    storyToken: "demo-story-northrye",
    brief: "demo-brief-northrye",
    audience: "Owner",
    columns: ["What went well on shift", "What slowed service", "What guests said", "Shout-outs"],
    notes: [
      ["What went well on shift", "Saturday lunch finally ran without a ticket older than twelve minutes.", false, "2026-11-14", "Rosa Nguyen"],
      ["What slowed service", "The pass died whenever two steaks and a vegan main landed together.", false, "2026-11-21", "Eli Brooks"],
      ["What guests said", "A guest said the room felt warm and the wait for pudding did not.", true, "2026-11-28", "Samira Cole"],
      ["What slowed service", "We 86'd the tart three Saturdays running because the prep list is still a photo in the group chat.", true, "2026-11-08", "Samira Cole"],
      ["Shout-outs", "Eli took the section by the door when a four-top arrived with a buggy and no booking.", false, "2026-12-02", "Rosa Nguyen"],
    ],
    milestones: [["Patio heaters went on", "2026-11-15"], ["New pudding finished before the rush", "2026-11-29"]],
    headline: "North & Rye got faster where the pass could see the ticket",
    paragraphs: [
      "November at North & Rye was a restaurant month: the shift, the guests, and the service. Saturday lunch finally held a twelve-minute ticket, and the room felt warm when the door section was covered.",
      "Service slowed when two steaks and a vegan main hit the pass together, and the tart was 86'd three Saturdays because prep still lives in a group chat.",
      "The owner can change the prep list and the pass. The floor can keep covering the door. That split is the brief.",
    ],
    goals: [
      ["Hold Saturday tickets under twelve minutes", "The pass already proved it once. Make the station order the default.", "Head chef", "Saturday ticket time stays under 12 minutes", "clear", "accepted", "We'll know it worked when a Saturday lunch has no ticket older than twelve minutes."],
      ["Write the prep list somewhere other than the group chat", "The tart ran out because the list was a photo.", "Sous chef", "The tart is on the pass every Saturday in December", "vague", "pending", "We'll know it worked when the tart is not 86'd for a missing prep."],
      ["Keep a spare pair of hands for the door", "Eli's cover saved a four-top. Name it on the rota.", "Floor lead", "The door section has a named cover on Fridays and Saturdays", "clear", "pending", ""],
    ],
    briefTitle: "Decision needed: the pass and the prep list",
    evidence: ["The pass died whenever two steaks and a vegan main landed together.", "We 86'd the tart three Saturdays running because the prep list is still a photo in the group chat."],
    impact: "North & Rye can keep writing floor goals, but the pass and the prep list sit with the owner. Service will keep slipping on Saturdays until that changes.",
    tried: "The team already held one Saturday under twelve minutes and covered the door for a walk-in. They cannot reprint the menu or hire the missing prep hour.",
    ask: "Please, Owner, decide who owns the Saturday prep list and whether the pass gets a third pair of hands before next month.",
    workaround: "Until then, the floor can keep a named door cover and 86 the tart earlier, before the rush.",
  },
  {
    id: "c2000000-0000-4000-8000-000000000001",
    type: "retail",
    name: "Lumen General",
    facilitator: "Priya Shah",
    people: ["Priya Shah", "Jonah Adeyemi", "Chris Pell"],
    anon: "Chris Pell",
    join: "demo-join-lumen",
    storyToken: "demo-story-lumen",
    brief: "demo-brief-lumen",
    audience: "Head office",
    columns: ["Wins on the floor", "What slowed us down", "What customers said", "Shout-outs"],
    notes: [
      ["Wins on the floor", "The candle wall stayed full through the first weekend of December.", false, "2026-12-05", "Priya Shah"],
      ["What slowed us down", "The delivery landed at 4pm on Saturday, straight into the queue.", false, "2026-11-21", "Jonah Adeyemi"],
      ["What customers said", "A customer said they could not find a gift bag without asking three people.", true, "2026-11-28", "Chris Pell"],
      ["What slowed us down", "The returns desk is still one person and a handwritten book.", true, "2026-11-14", "Chris Pell"],
      ["Shout-outs", "Jonah stayed to face the book table after close so Sunday opened clean.", false, "2026-12-01", "Priya Shah"],
    ],
    milestones: [["Winter candle drop", "2026-11-20"], ["New till went live", "2026-11-09"]],
    headline: "Lumen General looked after the floor and lost the queue",
    paragraphs: [
      "This month on the shop floor, the candle wall held and Sunday opened clean because someone faced the book table.",
      "Customers still could not find a gift bag, the Saturday delivery arrived into the queue, and returns are a handwritten book.",
      "Head office owns the delivery window and the returns process. The floor can keep the wall full.",
    ],
    goals: [
      ["Keep the candle wall full through December", "It held once. Make the fill part of close.", "Floor lead", "The candle wall is full at open every Saturday", "clear", "accepted", "We'll know it worked when Saturday open has no gaps on the candle wall."],
      ["Move the Saturday delivery off the queue", "4pm into a full shop is the slowdown.", "Head office", "No delivery between 12 and 4 on Saturday", "vague", "pending", "We'll know it worked when a Saturday delivery does not land in the queue."],
      ["Put gift bags where customers can see them", "Three people were asked for a bag.", "Floor lead", "Gift bags are on an end display, not behind the desk", "clear", "pending", ""],
    ],
    briefTitle: "Decision needed: Saturday deliveries and returns",
    evidence: ["The delivery landed at 4pm on Saturday, straight into the queue.", "The returns desk is still one person and a handwritten book."],
    impact: "The shop can face the floor. It cannot change the delivery window or replace the returns book. Those sit with head office.",
    tried: "The team kept the candle wall full and faced the book table after close. The queue still took the delivery.",
    ask: "Please, Head office, move the Saturday delivery out of 12 to 4 and replace the handwritten returns book before next month.",
    workaround: "Until then, the floor can stage one person for the door whenever a delivery is due.",
  },
  {
    id: "c3000000-0000-4000-8000-000000000001",
    type: "clinic",
    name: "Willow Family Clinic",
    facilitator: "Dr Anika Bose",
    people: ["Dr Anika Bose", "Helen Ward", "Omar Farid"],
    anon: "Omar Farid",
    join: "demo-join-willow",
    storyToken: "demo-story-willow",
    brief: "demo-brief-willow",
    audience: "Clinic management",
    columns: ["What went well", "Patient experience", "Safety concerns", "Shout-outs"],
    notes: [
      ["What went well", "The flu clinic Saturday finished the list and still closed on time.", false, "2026-11-14", "Dr Anika Bose"],
      ["Patient experience", "Patients said the new chairs in the waiting room made a long wait feel less exposed.", false, "2026-11-21", "Helen Ward"],
      ["Safety concerns", "The emergency buzzer in room 3 failed twice and we only found out when someone tested it.", true, "2026-11-28", "Omar Farid"],
      ["Patient experience", "A patient waited forty minutes after arrival and nobody told them why.", true, "2026-11-07", "Omar Farid"],
      ["Shout-outs", "Helen rewrote the triage card so the late list is visible without calling across the room.", false, "2026-12-02", "Dr Anika Bose"],
    ],
    milestones: [["Flu clinic Saturday", "2026-11-14"], ["New waiting-room chairs", "2026-11-18"]],
    headline: "Willow held the flu clinic and found a quiet safety hole",
    paragraphs: [
      "This month at Willow was about patients, safety, and the day on the floor. The flu clinic finished on time, and the waiting room felt less exposed.",
      "A buzzer in room 3 failed twice before anyone tested it, and a patient waited forty minutes with no explanation.",
      "Clinic management can fix the buzzer check and the wait message. The floor can keep the triage card Helen wrote.",
    ],
    goals: [
      ["Test the room 3 buzzer at the start of every clinic", "It failed twice and only a test found it.", "Nurse lead", "The buzzer is signed off before the first patient", "clear", "accepted", "We'll know it worked when a failed buzzer is caught before a patient is in the room."],
      ["Tell patients why they are waiting", "Forty minutes with no explanation.", "Reception", "Waits over 20 minutes get a spoken update", "vague", "pending", "We'll know it worked when a long wait comes with an explanation."],
      ["Keep Helen's triage card", "The late list is visible without a shout.", "Clinic lead", "The card is on the desk at open", "clear", "pending", ""],
    ],
    briefTitle: "Decision needed: the room 3 buzzer",
    evidence: ["The emergency buzzer in room 3 failed twice and we only found out when someone tested it.", "A patient waited forty minutes after arrival and nobody told them why."],
    impact: "The clinic can rewrite a card. It cannot replace a buzzer or add a wait script without clinic management. Safety notes stayed anonymous because saying them out loud still feels risky.",
    tried: "The team ran the flu clinic to time and put new chairs in the waiting room. The buzzer was only found by a test.",
    ask: "Please, Clinic management, replace or service the room 3 buzzer and agree a spoken update for waits over twenty minutes before next month.",
    workaround: "Until then, the nurse lead can test the buzzer before the first patient and reception can give one sentence of explanation at twenty minutes.",
  },
  {
    id: "c4000000-0000-4000-8000-000000000001",
    type: "hotel",
    name: "The Marlowe House",
    facilitator: "Greta Holm",
    people: ["Greta Holm", "Luis Ortega", "Nina Park"],
    anon: "Nina Park",
    join: "demo-join-marlowe",
    storyToken: "demo-story-marlowe",
    brief: "demo-brief-marlowe",
    audience: "General manager",
    columns: ["What went well for guests", "What broke the stay", "What guests told us", "Shout-outs"],
    notes: [
      ["What went well for guests", "The wedding weekend check-in stayed under eight minutes a room.", false, "2026-11-14", "Greta Holm"],
      ["What broke the stay", "Housekeeping and the desk still hand over late departures on paper.", false, "2026-11-21", "Luis Ortega"],
      ["What guests told us", "A guest said the room was perfect and the 11pm arrival felt like an interruption.", true, "2026-11-28", "Nina Park"],
      ["What broke the stay", "Night audit is still one person when a key fails.", true, "2026-11-08", "Nina Park"],
      ["Shout-outs", "Luis walked a late arrival up himself and the review named him.", false, "2026-12-03", "Greta Holm"],
    ],
    milestones: [["Wedding weekend", "2026-11-14"], ["New check-in desk", "2026-11-02"]],
    headline: "The Marlowe House checked a wedding in and lost the night",
    paragraphs: [
      "This month was about guests, the stay, and the handover between shifts. The wedding weekend moved, and a late arrival was walked upstairs.",
      "Late departures are still on paper between housekeeping and the desk, and a key failure at night is one person.",
      "The general manager can change the night cover and the handover. The desk can keep the eight-minute check-in.",
    ],
    goals: [
      ["Keep wedding check-in under eight minutes", "It held for a full weekend. Write the steps down.", "Front office", "The next group arrival stays under 8 minutes a room", "clear", "accepted", "We'll know it worked when a group arrival does not grow a queue in the lobby."],
      ["Replace the paper late-departure list", "Housekeeping and the desk miss each other.", "General manager", "Late departures live in one shared list", "vague", "pending", "We'll know it worked when a late departure is not a surprise at the desk."],
      ["Name a second person for night keys", "One person and a failed key is a long lobby.", "Night manager", "A second name is on the night rota", "clear", "pending", ""],
    ],
    briefTitle: "Decision needed: night cover and the handover",
    evidence: ["Housekeeping and the desk still hand over late departures on paper.", "Night audit is still one person when a key fails."],
    impact: "The house can walk a guest upstairs. It cannot add a night name or retire the paper list without the general manager.",
    tried: "The team held an eight-minute check-in for a wedding weekend. The night still depends on one person.",
    ask: "Please, General manager, name a second night key-holder and replace the paper late-departure list before next month.",
    workaround: "Until then, the desk can call housekeeping at 10am for every late departure instead of waiting for the paper.",
  },
  {
    id: "c5000000-0000-4000-8000-000000000001",
    type: "warehouse",
    name: "Redline Fulfilment",
    facilitator: "Marcus Hale",
    people: ["Marcus Hale", "Aisha Rahman", "Ben Ito"],
    anon: "Ben Ito",
    join: "demo-join-redline",
    storyToken: "demo-story-redline",
    brief: "demo-brief-redline",
    audience: "Site manager",
    columns: ["What moved well", "What slowed the floor", "Safety on shift", "Shout-outs"],
    notes: [
      ["What moved well", "Peak Tuesday cleared the outbound cages before the 6pm collection.", false, "2026-11-17", "Marcus Hale"],
      ["What slowed the floor", "Aisle C still bottlenecks when two pickers and a cage meet.", false, "2026-11-24", "Aisha Rahman"],
      ["Safety on shift", "The corner by the inbound door is being cut because the marked walk is blocked by returns.", true, "2026-11-10", "Ben Ito"],
      ["What slowed the floor", "Labels for the new sku arrived after the pick had started.", true, "2026-12-01", "Ben Ito"],
      ["Shout-outs", "Aisha rebuilt the cage layout so the late wave had a lane.", false, "2026-12-04", "Marcus Hale"],
    ],
    milestones: [["Peak week", "2026-11-16"], ["New cage layout", "2026-12-04"]],
    headline: "Redline cleared the cages and kept cutting one corner",
    paragraphs: [
      "This month on the floor was about the pick and safety. Peak Tuesday left on time, and the late wave finally had a lane.",
      "Aisle C still jams two pickers and a cage, labels arrived after the pick started, and the inbound corner is being cut because returns sit on the marked walk.",
      "The site manager can move the returns and the label timing. The floor can keep the lane Aisha built.",
    ],
    goals: [
      ["Keep the late-wave lane", "Aisha's layout worked. Do not let cages drift back.", "Floor lead", "The late-wave lane is clear at 4pm", "clear", "accepted", "We'll know it worked when the 6pm collection does not wait on a blocked lane."],
      ["Move returns off the marked walk", "People are cutting the inbound corner.", "Site manager", "The marked walk by inbound is clear at the start of every shift", "vague", "pending", "We'll know it worked when nobody is cutting the inbound corner."],
      ["Labels before the pick starts", "The new sku was picked blind.", "Inventory", "Labels are on the bay before the first pick", "clear", "pending", ""],
    ],
    briefTitle: "Decision needed: the inbound corner",
    evidence: ["The corner by the inbound door is being cut because the marked walk is blocked by returns.", "Labels for the new sku arrived after the pick had started."],
    impact: "The floor can rebuild a lane. It cannot move the returns bay or change when labels are printed without the site manager. The safety note was anonymous.",
    tried: "The team cleared peak Tuesday and gave the late wave a lane. The marked walk is still a returns shelf.",
    ask: "Please, Site manager, move returns off the marked walk and get labels onto the bay before the first pick, before next month.",
    workaround: "Until then, the shift lead can cone the corner at the start of the shift and pick the new sku last.",
  },
  {
    id: "c6000000-0000-4000-8000-000000000001",
    type: "salon",
    name: "Atelier North",
    facilitator: "Maya Chen",
    people: ["Maya Chen", "Jo Silva", "Ruth Okonkwo"],
    anon: "Ruth Okonkwo",
    join: "demo-join-atelier",
    storyToken: "demo-story-atelier",
    brief: "demo-brief-atelier",
    audience: "Owner",
    columns: ["What felt good in the chair", "What ran late", "What clients said", "Shout-outs"],
    notes: [
      ["What felt good in the chair", "The wedding week consultations finally had a twenty-minute gap and nobody rushed the colour.", false, "2026-11-13", "Maya Chen"],
      ["What ran late", "Friday books are still back to back from noon, so a late colour becomes everyone's problem.", false, "2026-11-20", "Jo Silva"],
      ["What clients said", "A client said the colour was lovely and the wait with foils on felt forgotten.", true, "2026-11-27", "Ruth Okonkwo"],
      ["What ran late", "The toner we actually use is still ordered when the bottle is empty.", true, "2026-11-06", "Ruth Okonkwo"],
      ["Shout-outs", "Jo took a junior's column when a bride arrived early.", false, "2026-12-04", "Maya Chen"],
    ],
    milestones: [["Wedding week", "2026-11-12"], ["New colour bar", "2026-11-03"]],
    headline: "Atelier North protected the wedding colour and lost Friday",
    paragraphs: [
      "This month in the salon was about clients, the chair, and the book. Wedding consultations had a real gap, and a junior's column was covered when a bride arrived early.",
      "Friday is still back to back, foils waited without a check, and toner is ordered only when the bottle is empty.",
      "The owner can change the Friday book and the order point. The floor can keep the wedding gap.",
    ],
    goals: [
      ["Keep a twenty-minute gap on wedding consultations", "It stopped the rush. Put it in the book.", "Salon lead", "Wedding consultations keep a 20-minute gap", "clear", "accepted", "We'll know it worked when a wedding consultation is not booked against the next colour."],
      ["Stop booking Friday noon back to back", "One late colour becomes the whole book.", "Owner", "Friday has one recovery gap between 12 and 3", "vague", "pending", "We'll know it worked when a late colour does not push the next client."],
      ["Reorder toner before the bottle is empty", "We are ordering from empty.", "Stock", "Toner is reordered at a marked line, not at empty", "clear", "pending", ""],
    ],
    briefTitle: "Decision needed: the Friday book",
    evidence: ["Friday books are still back to back from noon, so a late colour becomes everyone's problem.", "The toner we actually use is still ordered when the bottle is empty."],
    impact: "The salon can cover a column. It cannot open a gap in Friday's book or change the order point without the owner.",
    tried: "The team protected wedding consultations and covered an early bride. Friday still has no recovery.",
    ask: "Please, Owner, put one recovery gap in Friday's book between noon and three, and set a reorder line for toner, before next month.",
    workaround: "Until then, the salon lead can hold one junior column as the recovery when Friday is full.",
  },
  {
    id: "c7000000-0000-4000-8000-000000000001",
    type: "construction",
    name: "Field & Pine",
    facilitator: "Dan Okoye",
    people: ["Dan Okoye", "Siobhan Reilly", "Pete Lang"],
    anon: "Pete Lang",
    join: "demo-join-fieldpine",
    storyToken: "demo-story-fieldpine",
    brief: "demo-brief-fieldpine",
    audience: "Site manager",
    columns: ["What went to plan", "What blocked the programme", "Safety on site", "Shout-outs"],
    notes: [
      ["What went to plan", "The roof went on in the dry and the scaffold stayed clear for the crane.", false, "2026-11-18", "Dan Okoye"],
      ["What blocked the programme", "First fix waited two days because the drawing on site was revision C and the office had E.", false, "2026-11-25", "Siobhan Reilly"],
      ["Safety on site", "People are still cutting across the loading bay because the signed route is a mud path.", true, "2026-11-11", "Pete Lang"],
      ["What blocked the programme", "The brick delivery came a day late and nobody on site had been told.", true, "2026-12-02", "Pete Lang"],
      ["Shout-outs", "Siobhan stopped the first fix rather than build to the old drawing.", false, "2026-11-26", "Dan Okoye"],
    ],
    milestones: [["Roof on", "2026-11-18"], ["First fix stopped for the right drawing", "2026-11-25"]],
    headline: "Field & Pine got the roof on and refused the wrong drawing",
    paragraphs: [
      "This month on site was about the programme and safety. The roof went on in the dry, and first fix stopped rather than build to revision C.",
      "The office had revision E, the brick lorry was a day late with no call, and people are cutting the loading bay because the signed route is mud.",
      "The site manager can fix the drawing issue, the delivery call, and the route. The crew can keep stopping work that is on the wrong sheet.",
    ],
    goals: [
      ["Stop work when the drawing on site is not the latest", "Siobhan already did it. Make it the rule.", "Foreman", "No trade starts a fix on an outdated drawing", "clear", "accepted", "We'll know it worked when a superseded drawing is off the wall before the trade starts."],
      ["Stone the signed route so people stop cutting the bay", "The mud path is why they cut across.", "Site manager", "The signed route is walkable in the wet", "vague", "pending", "We'll know it worked when the loading bay is not a shortcut."],
      ["Call the site the day a delivery slips", "The bricks arrived as a surprise.", "Buyer", "A slipped delivery is phoned through the same day", "clear", "pending", ""],
    ],
    briefTitle: "Decision needed: the loading-bay shortcut",
    evidence: ["People are still cutting across the loading bay because the signed route is a mud path.", "The brick delivery came a day late and nobody on site had been told."],
    impact: "The crew can stop a wrong drawing. They cannot stone a path or make the buyer call. The safety note was anonymous, which is how it got said.",
    tried: "The crew got the roof on and refused to build to revision C. The shortcut and the surprise delivery remain.",
    ask: "Please, Site manager, make the signed route walkable and require a same-day call when a delivery slips, before next month.",
    workaround: "Until the path is stoned, the foreman can cone the bay at the start of the shift and keep the shortcut closed.",
  },
];

function esc(value) {
  return value.replace(/'/g, "''");
}

function uuid(prefix, n) {
  return `${prefix}-${String(n).padStart(12, "0")}`;
}

const lines = [];
lines.push(`-- Team types, workplace periods, and fictional demo rooms besides Harbor & Co.`);
lines.push(`ALTER TABLE rooms DROP CONSTRAINT IF EXISTS rooms_period_kind_check;`);
lines.push(`ALTER TABLE rooms ADD CONSTRAINT rooms_period_kind_check CHECK (period_kind IN ('shift', 'week', 'sprint', 'month', 'quarter', 'half', 'season', 'year', 'custom'));`);
lines.push(`ALTER TABLE rooms ADD COLUMN team_type TEXT NOT NULL DEFAULT 'software';`);
lines.push(`ALTER TABLE rooms ADD COLUMN anonymous_default BOOLEAN NOT NULL DEFAULT FALSE;`);
lines.push(`ALTER TABLE rooms DROP CONSTRAINT IF EXISTS rooms_team_type_check;`);
lines.push(`ALTER TABLE rooms ADD CONSTRAINT rooms_team_type_check CHECK (team_type IN ('software', 'restaurant', 'retail', 'clinic', 'hotel', 'warehouse', 'salon', 'construction', 'other'));`);
lines.push(`UPDATE rooms SET team_type = 'software', anonymous_default = FALSE WHERE id = 'a11ce000-0000-4000-8000-000000000001';`);

for (const demo of demos) {
  const prefix = demo.id.slice(0, 23);
  const people = demo.people.map((name, index) => ({
    id: uuid(prefix, 17 + index),
    name,
    facilitator: index === 0,
    token: `demo-participant-${demo.type}-${index + 1}`,
  }));
  lines.push(`INSERT INTO rooms (id, team_name, facilitator_name, period_kind, period_start, period_end, phase, votes_per_person, admin_token, join_token, story_token, is_demo, team_type, anonymous_default, goals_accepted, regenerate_used, goals) VALUES (`);
  lines.push(`  '${demo.id}', '${esc(demo.name)}', '${esc(demo.facilitator)}', 'month', '2026-11-06', '2026-12-06', 'reveal', 3,`);
  lines.push(`  'demo-admin-${demo.type}', '${demo.join}', '${demo.storyToken}', TRUE, '${demo.type}', TRUE, FALSE, FALSE,`);
  const goals = demo.goals.map((goal) => {
    const [title, detail, owner, metric, clarity, choice, signal] = goal;
    const experiment = signal
      ? { action: title, successSignal: signal, checkDate: "2027-01-06" }
      : null;
    return {
      title, detail, ownerPlaceholder: owner, metric, clarity, rewriteChoice: choice, experiment,
      ...(choice === "accepted" ? { original: { title: `We should sort ${title.toLowerCase()} sometime`, detail, metric: "Soon" } } : {}),
    };
  });
  lines.push(`  $g$${JSON.stringify(goals)}$g$::jsonb`);
  lines.push(`);`);
  lines.push(`INSERT INTO participants (id, room_id, display_name, participant_token, is_facilitator) VALUES`);
  lines.push(people.map((person) => `  ('${person.id}', '${demo.id}', '${esc(person.name)}', '${person.token}', ${person.facilitator ? "TRUE" : "FALSE"})`).join(",\n") + ";");
  lines.push(`INSERT INTO columns (id, room_id, title, position) VALUES`);
  lines.push(demo.columns.map((title, index) => `  ('${uuid(prefix, 33 + index)}', '${demo.id}', '${esc(title)}', ${index})`).join(",\n") + ";");
  const noteRows = demo.notes.map((note, index) => {
    const [column, body, anonymous, date, author] = note;
    const columnId = uuid(prefix, 33 + demo.columns.indexOf(column));
    const authorId = people.find((person) => person.name === author).id;
    return { id: uuid(prefix, 49 + index), columnId, body, anonymous, date, authorId };
  });
  lines.push(`INSERT INTO notes (id, room_id, column_id, body, anonymous, author_id, occurred_on) VALUES`);
  lines.push(noteRows.map((note) => `  ('${note.id}', '${demo.id}', '${note.columnId}', '${esc(note.body)}', ${note.anonymous ? "TRUE" : "FALSE"}, '${note.authorId}', '${note.date}')`).join(",\n") + ";");
  const votePairs = [[0, 0], [0, 1], [1, 2], [1, 0], [2, 1], [3, 2]];
  lines.push(`INSERT INTO votes (id, room_id, note_id, participant_id) VALUES`);
  lines.push(votePairs.map(([noteIndex, personIndex], index) => `  ('${uuid(prefix, 65 + index)}', '${demo.id}', '${noteRows[noteIndex].id}', '${people[personIndex].id}')`).join(",\n") + ";");
  lines.push(`INSERT INTO milestones (id, room_id, title, occurred_on) VALUES`);
  lines.push(demo.milestones.map(([title, date], index) => `  ('${uuid(prefix, 81 + index)}', '${demo.id}', '${esc(title)}', '${date}')`).join(",\n") + ";");
  const themes = [
    { name: demo.columns[0], summary: demo.notes[0][1], count: 1, noteIds: [noteRows[0].id], quotes: [demo.notes[0][1]], control: "team" },
    { name: demo.columns[1], summary: demo.notes[1][1], count: 2, noteIds: [noteRows[1].id, noteRows[3].id], quotes: [demo.notes[1][1], demo.notes[3][1]], control: "above" },
    { name: demo.columns[2], summary: demo.notes[2][1], count: 1, noteIds: [noteRows[2].id], quotes: [demo.notes[2][1]], control: "team" },
    { name: demo.columns[3], summary: demo.notes[4][1], count: 1, noteIds: [noteRows[4].id], quotes: [demo.notes[4][1]], control: "team" },
  ];
  const payload = {
    themes,
    story: { headline: demo.headline, paragraphs: demo.paragraphs },
    highlights: noteRows.slice(0, 3).map((note, index) => ({ noteId: note.id, text: demo.notes[index][1], votes: index === 0 ? 2 : 1, why: "The room marked this." })),
    goals: goals.map(({ original, ...goal }) => goal),
  };
  lines.push(`INSERT INTO ai_results (id, room_id, generation, source, message, model, payload) VALUES (`);
  lines.push(`  '${uuid(prefix, 97)}', '${demo.id}', 1, 'mock', NULL, NULL, $p$${JSON.stringify(payload)}$p$::jsonb`);
  lines.push(`);`);
  lines.push(`INSERT INTO leadership_briefs (id, room_id, brief_token, title, evidence, impact, already_tried, ask, reply_by, workaround, status) VALUES (`);
  lines.push(`  '${uuid(prefix, 113)}', '${demo.id}', '${demo.brief}', '${esc(demo.briefTitle)}', $e$${JSON.stringify(demo.evidence)}$e$::jsonb,`);
  lines.push(`  '${esc(demo.impact)}', '${esc(demo.tried)}', '${esc(demo.ask)}', '2026-12-20', '${esc(demo.workaround)}', 'draft'`);
  lines.push(`);`);
  lines.push(`INSERT INTO timeline_segments (room_id, bucket_key, summary) VALUES`);
  lines.push([
    `  ('${demo.id}', '2026-11-06', '${esc(demo.name)} opened the month on the floor.')`,
    `  ('${demo.id}', '2026-11-13', '${esc(demo.milestones[0][0])}. ${esc(demo.notes[0][1])}')`,
    `  ('${demo.id}', '2026-11-20', '${esc(demo.notes[1][1])}')`,
    `  ('${demo.id}', '2026-11-27', '${esc(demo.notes[2][1])}')`,
    `  ('${demo.id}', '2026-12-04', '${esc(demo.milestones[1][0])}.')`,
  ].join(",\n") + ";");
}

const out = "netlify/database/migrations/20261206220000_team_types_and_demos.sql";
writeFileSync(out, lines.join("\n") + "\n");
console.log(out, lines.length);
