/* Mako Music - scenes.js
   Each scene is a hand-written recipe: harmony, rhythm, orchestration and colour.
   Chord symbols are scale degrees, e.g. 4:M7 = IVmaj7, 5:/7 = V over the leading tone. */
(function (root) {
  const M = (root.Mako = root.Mako || {});

  // ---------- harmony ----------
  const PROG = {
    majorA: [
      '1:add9 | 5:/7 | 6:m7 | 3:m7 | 4:M7 | 1:/3 | 2:m7 | 5:7sus 5:7',
      '4:M7 | 5 | 3:m7 | 6:m7 | 2:m7 | 5:7sus 5:7 | 1:add9 | 1:M7',
      '1:add9 | 5:m7 1:7 | 4:M7 | 4:m6 | 1:/3 | 6:m7 | 2:m7 | 5:7sus 5:7',
      '1 | 3:7/#5 | 6:m7 | 5:m7 1:7 | 4:M7 | 3:m7 6:m7 | 2:m7 | 5:7sus 5',
      '6:m7 | 4:M7 | 1:add9 | 5:/7 | 6:m7 | 4:M7 | 2:m7 | 5:7sus 5',
      '1:add9 | 2:m7/1 | 5:/7 | 1:add9 | 6:m7 | 2:7/#4 | 5:7sus | 5:7',
    ],
    dreamA: [
      '1:M7 | 4:M7 | 1:M7 | 4:M7 | 6:m7 | 3:m7 | 4:M7 | 5:7sus 5',
      '4:M9 | 3:m7 | 2:m9 | 1:M7 | 4:M7 | 3:m7 6:m7 | 2:m7 | 5:9sus',
      '4:M7 | 5:/4 | 3:m7 | 6:m9 | 4:M7 | 3:7/#5 | 6:m7 | 2:m7 5:7sus',
      '1:M9 | 5:/7 | 4:M7/6 | 1:/5 | 4:M7 | 1:/3 | 2:m9 | 5:9sus 5',
    ],
    folkA: [
      '1 | 4:/1 | 1 | 5 | 6:m | 3:m | 4 | 5:7',
      '1 | 5:/7 | 6:m | 1:/5 | 4 | 1:/3 | 2:m7 | 5:7',
      '1 | 1:/3 | 4 | 5 | 1 | 6:m7 | 2:m7 | 5:7',
      '1 | 2:m7 | 3:m7 | 4 | 1:/5 | 6:m7 | 2:7 | 5:7',
    ],
    yonaA: [
      '1 | 1 | 4:6 | 1 | 6:m7 | 4 | 5:sus | 5',
      '6:m7 | 6:m7 | 4:add9 | 5 | 6:m7 | 3:m7 | 4:add9 | 5:sus 5',
      '1:add9 | 5 | 6:m7 | 4:add9 | 1:/3 | 4 | 2:m7 | 5:sus 5',
    ],
    minorA: [
      '1:m | 4:m7 | b7:7 | b3:M7 | b6:M7 | 2:m7b5 | 5:7sus | 5:7',
      '1:m | 1:m/b7 | b6:M7 | 5:7 | 1:m | 4:m7 | 2:m7b5 | 5:7',
      '1:m | 5:/7 | 1:m/b7 | 4:/6 | b6:M7 | b3:/5 | 4:m7 | 5:7sus 5:7',
    ],
    dorianA: [
      '1:m9 | 4:add9/1 | 1:m9 | 4:add9/1 | b3:M7 | 4 | b6:M7 | 5:m7',
      '1:madd9 | b7:add9/1 | b6:M7/1 | b7:add9/1 | 1:m7 | b3:M7 | 4:m9 | 5:7sus',
      '1:m9 | b7:add9 | 4:/6 | b6:M7 | b3:M7 | b7 | 4:m7 | 5:7sus',
    ],
    majorB: [
      '4:M7 | 5:/4 | 3:m7 | 6:m7 | 2:m7 | 3:7sus 3:7 | 6:m7 | 5:m7 1:7',
      'b6:M7 | b7 | 1:add9 | 1:M7 | b6:M7 | b7 | 4:m7 | 5:7sus',
      '6:m | 6:m7/5 | 4:M7 | 1:/3 | 2:m7 | 2:7/#4 | 5:7sus | 5:7',
      '6:m9 | 3:m7 | 4:M7 | 1:M7 | 2:m7 | 3:m7 | 4:M7 | 5:7sus 5:7',
      'b3:M7 | b7:/2 | 4:/1 | 4 | b3:M7 | b7 | 4:m7 | 5:7sus 5',
    ],
    minorB: [
      'b3 | b7:/2 | 1:m7 | 5:m7 | b6:M7 | b3:/5 | 4:m7 | 5:7',
      'b6:M7 | b7 | b3:M7 | 1:m7 | 4:m7 | b7:7 | b3:M7 | 5:7',
      '4:m7 | b7:7 | b3:M7 | b6:M7 | 2:m7b5 | 5:7 | 1:m | 5:7',
    ],
    dorianB: [
      'b6:M7 | b7 | 1:m7 | 1:m7 | b6:M7 | b7 | b3:M7 | 5:7sus',
      'b3:M7 | 4 | 1:m7 | 5:m7 | b3:M7 | 4 | b6:M7 | b7:sus b7',
    ],
  };
  // last two bars when a phrase must land
  const CLOSE = {
    major: ['2:m7 5:7 | 1:add9', '5:7sus 5:7 | 1:add9', '4:m6 | 1:add9', '2:m7 5:7sus | 1'],
    minor: ['4:m7 5:7 | 1:m', '2:m7b5 5:7 | 1:m', 'b6:M7 5:7 | 1:m'],
    dorian: ['b7:add9 | 1:m9', '5:m7 | 1:madd9', 'b6:M7 b7 | 1:madd9'],
  };

  // ---------- rhythm: two-bar cells in beats, negative = rest ----------
  const CELLS = {
    lyric4: [
      [1.5, .5, 1, 1, 3, 1], [1, 1, 1, 1, 3, .5, .5], [2, 1, 1, 2.5, .5, 1], [.5, .5, 1, 1, 1, 3, 1],
      [1.5, .5, 1.5, .5, 4], [3, .5, .5, 3, 1], [1, .5, .5, 2, 1, .5, .5, 2], [1.5, 1.5, 1, 1.5, .5, 2],
      [.5, 1, .5, 2, .5, 1, .5, 2], [2, 1.5, .5, 3, 1], [1, 2, 1, 3, 1], [1.5, .5, 2, 1, 1, 2],
    ],
    soar4: [
      [3, 1, 3, 1], [2, 2, 3, 1], [1.5, .5, 2, 3, 1], [3, .5, .5, 2, 2], [2, 1, 1, 4], [1.5, 1.5, 1, 3, 1],
      [1, 1, 2, 1, 1, 2], [3, .5, .5, 4],
    ],
    jaunty4: [
      [.5, .5, .5, .5, 1, 1, .5, .5, 1, 2], [1, .5, .5, 1, 1, 1, .5, .5, 2], [1, 1, .5, .5, 1, .5, .5, 1, 2],
      [.5, .5, 1, .5, .5, 1, .5, .5, .5, .5, 2], [.75, .25, .5, .5, 1, 1, .75, .25, 1, 2],
      [1.5, .5, .5, .5, 1, 1, 1, 1, -1], [1, .5, .5, .5, .5, 1, 1.5, .5, 2],
    ],
    waltz3: [
      [2, 1, 3], [1, 1, 1, 3], [3, 2, 1], [1.5, .5, 1, 2, 1], [1, 1, 1, 2, 1], [2, 1, 2, 1], [1, .5, .5, 1, 3],
      [2, .5, .5, 3], [1.5, .5, 1, 3],
    ],
    skip3: [
      [1, .5, .5, 1, 2, 1], [.5, .5, 1, 1, 2, 1], [1, 1, .5, .5, 1, 2], [1.5, .5, 1, 1, 1, 1], [1, .5, .5, .5, .5, 1, 2],
    ],
    cad4: [[1, 1, 1, 1, 3, -1], [1.5, .5, 2, 3, -1], [2, 1, 1, 3, -1], [1, 1, 2, 3, -1], [.5, .5, 1, 2, 3, -1], [3, 1, 3, -1]],
    cad3: [[2, 1, 3], [1, 1, 1, 3], [1.5, .5, 1, 3], [1, 2, 3]],
  };
  const PICKUP = { 4: [[], [.5, .5], [1], [.5, .5, .5], [.5, .5, .5, .5], [1, .5, .5]], 3: [[], [1], [.5, .5], [1, 1]] };

  // ---------- orchestration words ----------
  /* e: energy 1-5. lead/double/counter name instruments. piano/harp/pad/bass/rhythm name patterns. */
  const SCENES = [
    {
      id: 'sky', name: 'Above the clouds', line: 'Wide wings, warm wind, the whole valley below.',
      meter: 4, bpm: [112, 126], keys: [2, 7, 5, 0], mode: 'major', A: 'majorA', B: 'majorB', cells: ['lyric4', 'soar4'], cellsB: ['soar4'],
      lift: [2, 3], ambience: 'wind', centre: 71, rubato: .7,
      parts: {
        intro: { e: 2, piano: 'arp8', pad: 'soft', harp: 'rise' },
        A: { e: 2, lead: ['flute', 'oboe', 'piano'], piano: 'arp8', pad: 'soft', bass: 'long' },
        'A+': { e: 3, lead: ['violins'], double: ['flute'], piano: 'arp8', pad: 'mid', bass: 'half', counter: 'celli', rhythm: 'spicSoft', perc: 'light' },
        B: { e: 3, lead: ['clarinet', 'horn', 'oboe'], piano: 'rise', pad: 'mid', harp: 'rise', bass: 'long', counter: 'flute' },
        I: { e: 1, lead: ['piano'], double: ['celesta'], piano: 'rise', pad: 'soft' },
        C: { e: 3, lead: ['horn'], piano: 'arp8', pad: 'mid', bass: 'half', rhythm: 'spicSoft', perc: 'light' },
        'B+': { e: 4, lead: ['violins'], double: ['clarinet'], piano: 'arp8', pad: 'mid', harp: 'rise', bass: 'half', counter: 'horn', rhythm: 'spic', perc: 'light', build: 1 },
        'A*': { e: 5, lead: ['violins'], double: ['flute', 'pianoOct'], piano: 'arp8', pad: 'full', bass: 'drive', counter: 'horn', rhythm: 'spic', perc: 'full', glock: 1 },
        outro: { e: 1, lead: ['piano'], piano: 'rise', pad: 'soft', bass: 'long' },
      },
      words: [['Paper', 'Silver', 'Borrowed', 'Seventh', 'Feathered', 'Wandering'], ['Wings', 'Glider', 'Tailwind', 'Cloud Harbour', 'Sky Road', 'Updraft']],
    },
    {
      id: 'rain', name: 'Rainy bus stop', line: 'One umbrella, two travellers, no hurry at all.',
      meter: 4, bpm: [66, 76], keys: [5, 10, 3, 0], mode: 'major', A: 'dreamA', B: 'majorB', cells: ['lyric4'], cellsB: ['lyric4', 'soar4'],
      lift: [0, 2], ambience: 'rain', centre: 70, rubato: 1.2,
      parts: {
        intro: { e: 1, piano: 'rise' },
        A: { e: 1, lead: ['piano'], piano: 'rise', rhythm: 'drops' },
        'A+': { e: 2, lead: ['clarinet', 'flute'], piano: 'arp8', pad: 'soft', bass: 'long', rhythm: 'drops' },
        B: { e: 3, lead: ['oboe', 'solovln'], piano: 'arp8', pad: 'mid', bass: 'long', harp: 'rise' },
        I: { e: 1, lead: ['celesta'], piano: 'rise', rhythm: 'drops' },
        C: { e: 2, lead: ['celliLead'], piano: 'arp8', pad: 'soft', bass: 'long' },
        'B+': { e: 3, lead: ['violins'], piano: 'arp8', pad: 'mid', bass: 'long', counter: 'clarinet', build: 1 },
        'A*': { e: 4, lead: ['violins'], double: ['pianoOct'], piano: 'arp8', pad: 'full', bass: 'half', counter: 'celli', harp: 'rise', perc: 'swell' },
        outro: { e: 1, lead: ['piano'], piano: 'rise', pad: 'soft' },
      },
      words: [['Umbrella', 'Puddle', 'Patient', 'Half-Past-Six', 'Dripping', 'Quiet'], ['Waltz for Two', 'Lullaby', 'Bus Stop', 'Leaves', 'Lantern', 'Visitor']],
    },
    {
      id: 'meadow', name: 'Summer meadow', line: 'Grasshoppers, laundry lines and a shortcut home.',
      meter: 4, bpm: [100, 114], keys: [7, 0, 5, 2], mode: 'major', A: 'folkA', B: 'majorB', cells: ['jaunty4'], cellsB: ['lyric4'],
      lift: [2], ambience: 'birds', centre: 72, rubato: .5,
      parts: {
        intro: { e: 2, rhythm: 'pizz', harp: 'rise' },
        A: { e: 2, lead: ['flute', 'clarinet'], rhythm: 'pizz', piano: 'offbeat' },
        'A+': { e: 3, lead: ['oboe', 'flute'], double: ['glock'], rhythm: 'pizz', piano: 'offbeat', pad: 'soft', counter: 'clarinet', perc: 'shake' },
        B: { e: 3, lead: ['violins'], piano: 'arp8', pad: 'mid', bass: 'half', harp: 'rise', counter: 'celli' },
        I: { e: 2, lead: ['piano'], rhythm: 'pizz', double: ['celesta'] },
        C: { e: 2, lead: ['clarinet'], rhythm: 'pizz', piano: 'offbeat', pad: 'soft' },
        'B+': { e: 4, lead: ['violins'], double: ['flute'], piano: 'arp8', pad: 'mid', bass: 'half', counter: 'horn', perc: 'shake', build: 1 },
        'A*': { e: 5, lead: ['violins'], double: ['flute', 'glock'], rhythm: 'pizz', piano: 'arp8', pad: 'full', bass: 'drive', counter: 'horn', perc: 'bright' },
        outro: { e: 2, lead: ['flute'], rhythm: 'pizz', harp: 'rise', pad: 'soft' },
      },
      words: [['Grasshopper', 'Clothesline', 'Barefoot', 'Cucumber', 'Bicycle', 'Straw Hat'], ['Parade', 'Shortcut', 'Afternoon', 'Summer', 'Song', 'Holiday']],
    },
    {
      id: 'forest', name: 'Spirit forest', line: 'Something old is watching kindly from the moss.',
      meter: 4, bpm: [62, 72], keys: [2, 4, 9, 11], mode: 'dorian', A: 'dorianA', B: 'dorianB', cells: ['soar4', 'lyric4'], cellsB: ['soar4'],
      lift: [0, 3], ambience: 'night', centre: 71, rubato: 1,
      parts: {
        intro: { e: 1, harp: 'arp', pad: 'trem' },
        A: { e: 1, lead: ['flute'], harp: 'arp', pad: 'soft' },
        'A+': { e: 2, lead: ['oboe', 'solovln'], harp: 'arp', pad: 'soft', bass: 'long', rhythm: 'mallet', double: ['celesta'] },
        B: { e: 3, lead: ['celliLead', 'horn'], harp: 'arp', pad: 'mid', bass: 'long', piano: 'rise' },
        I: { e: 1, lead: ['celesta'], harp: 'rise', pad: 'trem' },
        C: { e: 2, lead: ['clarinet'], harp: 'arp', pad: 'soft', bass: 'long', rhythm: 'mallet' },
        'B+': { e: 4, lead: ['violins'], piano: 'arp8', pad: 'mid', bass: 'long', counter: 'horn', perc: 'deep', build: 1 },
        'A*': { e: 5, lead: ['violins'], double: ['flute'], piano: 'arp8', harp: 'rise', pad: 'full', bass: 'half', counter: 'horn', perc: 'deep' },
        outro: { e: 1, lead: ['flute'], harp: 'arp', pad: 'trem' },
      },
      words: [['Mossy', 'Sleeping', 'Thousand-Ring', 'Hollow', 'Pale', 'Listening'], ['Guardian', 'Cedar', 'Footsteps', 'Hollow Tree', 'Spring', 'Children']],
    },
    {
      id: 'waltz', name: 'Clockwork waltz', line: 'A creaking house goes dancing over the hills.',
      meter: 3, bpm: [150, 168], keys: [7, 9, 2, 0], mode: 'minor', A: 'minorA', B: 'minorB', cells: ['waltz3'], cellsB: ['waltz3', 'skip3'],
      lift: [2, 3], ambience: 'none', centre: 71, rubato: 1,
      parts: {
        intro: { e: 2, piano: 'waltz' },
        A: { e: 2, lead: ['piano', 'accordion'], piano: 'waltz', pad: 'soft' },
        'A+': { e: 3, lead: ['violins', 'accordion'], piano: 'waltz', pad: 'mid', rhythm: 'pizzWaltz', counter: 'clarinet', perc: 'waltz' },
        B: { e: 3, lead: ['clarinet', 'oboe'], piano: 'waltz', pad: 'mid', rhythm: 'pizzWaltz', harp: 'rise' },
        I: { e: 1, lead: ['celesta'], piano: 'arp3' },
        C: { e: 2, lead: ['solovln'], piano: 'arp3', pad: 'soft', bass: 'long' },
        'B+': { e: 4, lead: ['violins'], double: ['clarinet'], piano: 'waltz', pad: 'mid', rhythm: 'pizzWaltz', counter: 'horn', perc: 'waltz', build: 1 },
        'A*': { e: 5, lead: ['violins'], double: ['flute', 'accordion'], piano: 'waltz', pad: 'full', rhythm: 'pizzWaltz', bass: 'drive', counter: 'horn', perc: 'waltzFull', glock: 1 },
        outro: { e: 1, lead: ['piano'], piano: 'arp3', pad: 'soft' },
      },
      words: [['Clockwork', 'Crooked', 'Chimney', 'Runaway', 'Brass', 'Midnight'], ['Waltz', 'Carousel', 'Staircase', 'Ballroom', 'House', 'Dancer']],
    },
    {
      id: 'sea', name: 'Train across the sea', line: 'The tracks are under water and the light is leaving.',
      meter: 4, bpm: [72, 84], keys: [3, 5, 10, 0], mode: 'major', A: 'dreamA', B: 'majorB', cells: ['lyric4', 'soar4'], cellsB: ['soar4'],
      lift: [0, 2, 3], ambience: 'waves', centre: 70, rubato: 1.1,
      parts: {
        intro: { e: 1, piano: 'pulse' },
        A: { e: 1, lead: ['piano'], piano: 'pulse', pad: 'soft' },
        'A+': { e: 2, lead: ['piano', 'flute'], double: ['celesta'], piano: 'arp8', pad: 'soft', bass: 'long' },
        B: { e: 3, lead: ['solovln', 'oboe'], piano: 'arp8', pad: 'mid', bass: 'long', counter: 'celli' },
        I: { e: 1, lead: ['celesta'], piano: 'pulse', pad: 'trem' },
        C: { e: 2, lead: ['horn', 'celliLead'], piano: 'rise', pad: 'soft', bass: 'long' },
        'B+': { e: 3, lead: ['violins'], piano: 'arp8', pad: 'mid', bass: 'long', counter: 'horn', build: 1 },
        'A*': { e: 4, lead: ['violins'], double: ['pianoOct'], piano: 'arp8', pad: 'full', bass: 'half', counter: 'celli', harp: 'rise', perc: 'swell' },
        outro: { e: 1, lead: ['piano'], piano: 'pulse', pad: 'soft' },
      },
      words: [['Last', 'Shallow', 'Evening', 'Lighthouse', 'Salt', 'Unhurried'], ['Station', 'Tide', 'Passenger', 'Horizon', 'Ticket', 'Platform']],
    },
    {
      id: 'town', name: 'Bakery by the harbour', line: 'Warm bread, red roofs, a cat who knows the way.',
      meter: 3, bpm: [116, 132], keys: [5, 7, 0, 2], mode: 'major', A: 'folkA', B: 'majorB', cells: ['skip3', 'waltz3'], cellsB: ['waltz3'],
      lift: [2], ambience: 'town', centre: 72, rubato: .6,
      parts: {
        intro: { e: 2, rhythm: 'pizzWaltz', accordion: 1 },
        A: { e: 2, lead: ['accordion', 'clarinet'], rhythm: 'pizzWaltz', piano: 'waltzLite' },
        'A+': { e: 3, lead: ['flute', 'clarinet'], double: ['glock'], rhythm: 'pizzWaltz', piano: 'waltzLite', pad: 'soft', perc: 'tri' },
        B: { e: 3, lead: ['violins', 'solovln'], piano: 'arp3', pad: 'mid', bass: 'long', counter: 'clarinet', harp: 'rise' },
        I: { e: 2, lead: ['piano'], rhythm: 'pizzWaltz' },
        C: { e: 2, lead: ['oboe'], rhythm: 'pizzWaltz', piano: 'arp3', pad: 'soft' },
        'B+': { e: 4, lead: ['violins'], double: ['clarinet'], piano: 'arp3', pad: 'mid', bass: 'half', counter: 'celli', perc: 'tri', build: 1 },
        'A*': { e: 4, lead: ['violins'], double: ['accordion', 'glock'], rhythm: 'pizzWaltz', piano: 'waltz', pad: 'full', counter: 'horn', perc: 'waltz' },
        outro: { e: 2, lead: ['accordion'], rhythm: 'pizzWaltz', harp: 'rise' },
      },
      words: [['Cinnamon', 'Red Roof', 'Window-Box', 'Flour-Dusted', 'Harbour', 'Errand'], ['Morning', 'Cat', 'Delivery', 'Broom', 'Market', 'Oven']],
    },
    {
      id: 'dusk', name: 'Farewell at dusk', line: 'You turn at the top of the hill and wave once more.',
      meter: 4, bpm: [62, 72], keys: [3, 8, 5, 10], mode: 'major', A: 'majorA', B: 'majorB', cells: ['lyric4'], cellsB: ['soar4', 'lyric4'],
      lift: [2, 3], ambience: 'crickets', centre: 70, rubato: 1.3,
      parts: {
        intro: { e: 1, piano: 'rise' },
        A: { e: 1, lead: ['piano'], piano: 'arp8' },
        'A+': { e: 2, lead: ['solovln', 'celliLead'], piano: 'arp8', pad: 'soft', bass: 'long' },
        B: { e: 3, lead: ['oboe', 'flute'], piano: 'arp8', pad: 'mid', bass: 'long', counter: 'celli', harp: 'rise' },
        I: { e: 1, lead: ['piano'], piano: 'rise' },
        C: { e: 2, lead: ['clarinet'], piano: 'arp8', pad: 'soft', bass: 'long' },
        'B+': { e: 4, lead: ['violins'], piano: 'arp8', pad: 'mid', bass: 'half', counter: 'horn', build: 1 },
        'A*': { e: 5, lead: ['violins'], double: ['pianoOct'], piano: 'arp8', pad: 'full', bass: 'half', counter: 'horn', harp: 'rise', perc: 'grand' },
        outro: { e: 1, lead: ['piano'], piano: 'rise', pad: 'soft' },
      },
      words: [['Unspoken', 'Remembered', 'Long', 'Unsent', 'Hilltop', 'Lingering'], ['Evening', 'Goodbye', 'Letter', 'Shadow', 'Promise', 'Swallows']],
    },
    {
      id: 'lantern', name: 'Lantern festival', line: 'Wooden sandals, river lights, the drum begins.',
      meter: 4, bpm: [104, 118], keys: [9, 2, 7, 4], mode: 'yonanuki', A: 'yonaA', B: 'yonaA', cells: ['jaunty4', 'lyric4'], cellsB: ['soar4', 'lyric4'],
      lift: [2, 3], ambience: 'crickets', centre: 72, rubato: .4,
      parts: {
        intro: { e: 2, rhythm: 'mallet', perc: 'taiko' },
        A: { e: 2, lead: ['flute'], rhythm: 'mallet', perc: 'taiko', bass: 'pizz' },
        'A+': { e: 3, lead: ['flute', 'oboe'], double: ['marimbaLead'], rhythm: 'mallet', perc: 'taiko', pad: 'soft', bass: 'pizz', harp: 'arp' },
        B: { e: 3, lead: ['violins', 'solovln'], piano: 'arp8', pad: 'mid', bass: 'long', harp: 'rise' },
        I: { e: 1, lead: ['celesta'], harp: 'arp' },
        C: { e: 3, lead: ['clarinet'], rhythm: 'mallet', perc: 'taiko', pad: 'soft', bass: 'pizz' },
        'B+': { e: 4, lead: ['violins'], piano: 'arp8', pad: 'mid', bass: 'half', counter: 'horn', perc: 'taiko', build: 1 },
        'A*': { e: 5, lead: ['violins'], double: ['flute', 'glock'], rhythm: 'mallet', piano: 'arp8', pad: 'full', bass: 'drive', counter: 'horn', perc: 'taikoFull' },
        outro: { e: 2, lead: ['flute'], rhythm: 'mallet', perc: 'taiko', pad: 'soft' },
      },
      words: [['River', 'Paper', 'Firefly', 'Goldfish', 'Red', 'Thousandth'], ['Lanterns', 'Procession', 'Drum', 'Mask', 'Bridge', 'Wish']],
    },
  ];

  Object.assign(M, { PROG, CLOSE, CELLS, PICKUP, SCENES, scene: (id) => SCENES.find((s) => s.id === id) || SCENES[0] });
  if (typeof module !== 'undefined') module.exports = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
