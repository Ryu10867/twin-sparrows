// ─────────────────────────────────────────────────────────────
//  All brand details, products and process copy live here.
//  Edit this file to change names, text, colours or contact info.
// ─────────────────────────────────────────────────────────────

export const BRAND = {
  name: 'Twin Sparrows',
  full: 'Twin Sparrows Organic Foods',
  sub: 'Organic Foods',
  tagline: 'Pure for Sure',
  phone: '+91 77600 41834',
  // WhatsApp: assumed to be the same number as the phone (country code, no +). Change it if WhatsApp is on another number.
  whatsapp: '917760041834',
  address: ['Opposite to Venkataramana Temple', 'Ananth Nagar, Electronic City', 'Bengaluru – 560100'],
  // "Get directions" + the QR code. Best: paste the exact Google Maps share link of the store here
  // (open the store in Google Maps → Share → Copy link). Until then it searches for the address.
  // (kept short on purpose: the QR code on the page gets denser — harder to scan — the longer this is)
  maps: 'https://www.google.com/maps/search/?api=1&query=Twin+Sparrows+Organic+Foods,+Venkataramana+Temple,+Ananth+Nagar,+Electronic+City,+Bengaluru+560100',
  offer: 'Bring our pamphlet to the store to avail special discounts!',
};

// ── shared step templates ───────────────────────────────────
const filterE = (o = {}) => ({
  type: 'filter', kicker: 'Filtration', title: 'Filtered through cotton',
  text: 'Fresh oil trickles through layers of cotton cloth by gravity alone. No bleaching, no deodorising — just patience.',
  facts: ['Cotton cloth', 'Gravity-fed'], ...o,
});
const settleE = (o = {}) => ({
  type: 'settle', kicker: 'Settling', title: 'Left to rest and clear',
  text: 'The oil rests in steel tanks. Fine particles sink to the bottom on their own and the oil above turns clear and bright.',
  facts: ['Rested 2–3 days', 'Naturally clear'], ...o,
});
const bottleE = (o = {}) => ({
  type: 'bottle', kicker: 'Bottling', title: 'Sealed fresh, batch by batch',
  text: 'The clear oil is filled into food-grade bottles, sealed and batch-coded — usually within days of pressing.',
  facts: ['Food-grade packaging', 'Batch-coded'], ...o,
});
const filterH = (o = {}) => ({
  type: 'filter', kicker: 'Straining', title: 'Strained through cotton',
  text: 'The warm herbal oil is strained through layers of cotton cloth to remove every bit of herb residue.',
  facts: ['Cotton cloth', 'No residue'], ...o,
});
const settleH = (o = {}) => ({
  type: 'settle', kicker: 'Maturing', title: 'Rested to mature',
  text: 'The oil rests for days so the last particles settle and the herbal notes deepen and round out.',
  facts: ['Rested for days', 'Naturally clear'], ...o,
});
const bottleH = (o = {}) => ({
  type: 'bottle', kicker: 'Bottling', title: 'Bottled with care',
  text: 'The matured oil is filled, sealed and batch-coded — ready for your weekly champi.',
  facts: ['Sealed fresh', 'Batch-coded'], ...o,
});

// ── EDIBLE OILS ──────────────────────────────────────────────
const edible = [
  {
    id: 'groundnut', badge: 'Bestseller', name: 'Groundnut Oil', local: 'Mungfali Tel',
    tagline: 'Nutty, golden and made for Indian frying.',
    tags: ['Wood-pressed', 'Unrefined', 'High smoke point'],
    oil: '#E2A72E', oilDeep: '#A8660F',
    seed: 'peanut', pod: 'peanutPod', crack: 'peanut', plant: 'bush', podsInSoil: true,
    leaf: '#5E8C3A', flower: '#F2C230', plantH: 0.75, harvestItems: ['peanutPod'],
    desc: 'Churned slowly in our own wooden ghani from hand-sorted groundnuts, our oil keeps the natural aroma, colour and nutrients that refining strips away.',
    benefits: ['Naturally rich in Vitamin E', 'Good source of mono-unsaturated fats (MUFA)', 'High smoke point — stable for deep frying', 'No chemicals, no bleaching, no preservatives'],
    uses: ['Deep frying', 'Tadka', 'Everyday sabzi', 'Snacks'],
    sizes: ['500 ml', '1 L', '5 L', '15 L tin'],
    steps: [
      { type: 'harvest', kicker: 'Harvest', title: 'Sun-ripened in the soil', text: 'Groundnuts grow underground. Once the pods are fully mature, the plants are pulled by hand and the pods are left to dry in the sun.', facts: ['Hand-harvested', 'Sun-dried pods'] },
      { type: 'crack', kicker: 'Shelling', title: 'Cracked open, gently', text: 'Dried pods are shelled to free the red-skinned kernels. Only plump, whole kernels move ahead — broken and shrivelled ones are set aside.', facts: ['Whole kernels only', 'Skins kept on'] },
      { type: 'clean', kicker: 'Cleaning', title: 'Sieved, blown and hand-sorted', text: 'Kernels dance across vibrating sieves while an air blower lifts away husk, dust and tiny stones. A final hand-sort catches anything that slipped through.', facts: ['3-stage cleaning', 'Hand-sorted'] },
      { type: 'press', variant: 'ghani', kicker: 'Wood pressing', title: 'Churned in our wooden ghani', text: 'Kernels go into our wooden ghani (chekku), where a heavy wooden pestle churns them round and round. It turns slowly, so the oil stays cool and keeps its aroma, flavour and nutrients.', facts: ['Churned every day', 'Slow-turning pestle', 'Zero solvents'] },
      filterE(), settleE(), bottleE(),
      { type: 'final', kicker: 'Ready', title: 'From our ghani to your kitchen', text: 'A nutty, golden oil with a high smoke point — made for pakoras, tadka and everyday cooking.', facts: ['Rich in Vitamin E', 'Unrefined'] },
    ],
  },
  {
    id: 'mustard', name: 'Mustard Oil', local: 'Kachi Ghani Sarson Tel',
    tagline: 'Bold, pungent and proudly kachi ghani.',
    tags: ['Kachi ghani', 'Pungent', 'Wood-pressed'],
    oil: '#D08A12', oilDeep: '#8F4E08',
    seed: 'mustard', pod: 'silique', crack: 'pod', plant: 'bush',
    leaf: '#6E9A3C', flower: '#F5D328', plantH: 1.15, harvestItems: ['silique'],
    desc: 'Churned cold from small, dark mustard seeds in our wooden ghani, so the sharp, eye-watering kick stays exactly where it belongs.',
    benefits: ['Natural pungency from allyl isothiocyanate', 'Contains omega-3 (ALA) and MUFA', 'Traditionally used for massage and winter care', 'Unrefined — no chemicals, no blending'],
    uses: ['Pickles (achaar)', 'Sarson ka saag', 'Fish curry', 'Massage'],
    sizes: ['500 ml', '1 L', '5 L', '15 L tin'],
    steps: [
      { type: 'harvest', kicker: 'Harvest', title: 'Fields of gold', text: 'Mustard is harvested when the slender pods turn brown and the tiny seeds inside begin to rattle.', facts: ['Harvested ripe', 'Partner farms'] },
      { type: 'crack', kicker: 'Threshing', title: 'Pods split, seeds set free', text: 'The dried plants are threshed so the pods split open and release thousands of reddish-brown seeds.', facts: ['Gentle threshing', 'Whole seeds'] },
      { type: 'clean', kicker: 'Cleaning', title: 'Cleaned seed by seed', text: 'Seeds pass over fine sieves and an air blower that removes chaff, dust and weed seeds.', facts: ['Fine-mesh sieves', 'Dust-free'] },
      { type: 'dry', kicker: 'Sun drying', title: 'Dried under an open sky', text: 'Seeds are spread on woven mats and dried in the sun until they reach just the right moisture to press cleanly.', facts: ['Natural sunlight', '~6% moisture'] },
      { type: 'press', variant: 'ghani', kicker: 'Kachi ghani', title: 'Pressed the cold way', text: 'Pressed in a wooden ghani without heat, so the oil keeps its deep amber colour and that famous pungent kick.', facts: ['Below 45 °C', 'No heat, no solvents'] },
      filterE(), settleE(), bottleE(),
      { type: 'final', kicker: 'Ready', title: 'Bold flavour, honest oil', text: 'Deep amber and full of character — the soul of pickles, saag and Bengali fish curry.', facts: ['Strong aroma', 'Unrefined'] },
    ],
  },
  {
    id: 'sesame', name: 'Sesame Oil', local: 'Til / Gingelly Oil',
    tagline: 'Golden, aromatic and a South Indian staple.',
    tags: ['Wood-pressed', 'Gingelly', 'Aromatic'],
    oil: '#D9A23C', oilDeep: '#93621A',
    seed: 'sesame', pod: 'capsule', crack: 'pod', plant: 'bush',
    leaf: '#5B8A3E', flower: '#F6DDE8', plantH: 1.25, harvestItems: ['capsule'],
    desc: 'Churned from cleaned, sun-dried sesame seeds in our wooden ghani for a deep, nutty aroma and a rich golden colour.',
    benefits: ['Natural antioxidants — sesamol & sesamin', 'Good balance of MUFA and PUFA', 'Traditional choice for oil pulling and massage', 'Unrefined and chemical-free'],
    uses: ['South Indian cooking', 'Chutneys & podi', 'Oil pulling', 'Massage'],
    sizes: ['500 ml', '1 L', '5 L'],
    steps: [
      { type: 'harvest', kicker: 'Harvest', title: 'Ripe capsules on tall stalks', text: 'Sesame plants are cut when the capsules turn yellow, then stacked upright to dry in the sun.', facts: ['Hand-cut stalks', 'Sun-dried'] },
      { type: 'crack', kicker: 'Threshing', title: 'Shaken loose', text: 'As the capsules dry they split open on their own — the stalks are shaken over sheets to collect the tiny seeds.', facts: ['Natural splitting', 'Whole seeds'] },
      { type: 'clean', kicker: 'Cleaning', title: 'Washed and sieved', text: 'Seeds are washed and sieved to remove sand, dust and tiny stones.', facts: ['Washed seeds', 'Stone-free'] },
      { type: 'dry', kicker: 'Sun drying', title: 'Crisp under the sun', text: 'After washing, the seeds are dried on woven mats until crisp and ready for pressing.', facts: ['Natural sunlight', 'Crisp & dry'] },
      { type: 'press', variant: 'ghani', kicker: 'Wood pressing', title: 'Slow wooden pressing', text: 'The seeds are crushed in a wooden ghani at a slow pace, so the delicate aroma is never lost to heat.', facts: ['Below 45 °C', 'Rich aroma'] },
      filterE(), settleE(), bottleE(),
      { type: 'final', kicker: 'Ready', title: 'Liquid gold for your kitchen', text: 'Nutty, aromatic sesame oil — the secret behind authentic South Indian flavour.', facts: ['Antioxidant-rich', 'Unrefined'] },
    ],
  },
  {
    id: 'sunflower', name: 'Sunflower Oil', local: 'Surajmukhi Tel',
    tagline: 'Light, mild and wood-pressed from the sun’s own flower.',
    tags: ['Wood-pressed', 'Light taste', 'Everyday use'],
    oil: '#F0CF4A', oilDeep: '#B98F12',
    seed: 'sunflowerKernel', pod: 'sunflower', crack: 'sunflower', plant: 'sunflower',
    leaf: '#4F8A35', harvestItems: ['sunflower'],
    desc: 'Churned from de-hulled sunflower kernels in our wooden ghani — light in taste and colour, and naturally rich in Vitamin E.',
    benefits: ['Excellent source of Vitamin E', 'Light, neutral taste', 'Rich in linoleic acid (PUFA)', 'Wood-pressed, unrefined'],
    uses: ['Everyday cooking', 'Salads', 'Baking', 'Light frying'],
    sizes: ['500 ml', '1 L', '5 L'],
    steps: [
      { type: 'harvest', kicker: 'Harvest', title: 'Faces to the sun', text: 'Sunflower heads are cut when their backs turn yellow-brown and the seeds are plump and dry.', facts: ['Ripe heads only', 'Sun-dried'] },
      { type: 'crack', kicker: 'Dehulling', title: 'Out of the shell', text: 'The striped seeds are gently de-hulled to release pale kernels — less hull means a lighter, cleaner oil.', facts: ['De-hulled kernels', 'Lighter oil'] },
      { type: 'clean', kicker: 'Cleaning', title: 'Cleaned and graded', text: 'Kernels are sieved and air-cleaned to remove hull fragments, dust and anything undersized.', facts: ['Air-cleaned', 'Graded by size'] },
      { type: 'press', variant: 'ghani', kicker: 'Wood pressing', title: 'Churned slow in wood', text: 'The kernels are churned in our wooden ghani at a gentle pace, giving a light, clean oil that keeps its natural Vitamin E.', facts: ['Wooden ghani', 'Zero solvents'] },
      filterE(), settleE(), bottleE(),
      { type: 'final', kicker: 'Ready', title: 'Light and everyday-easy', text: 'Mild, clean and naturally rich in Vitamin E — your everyday cooking oil.', facts: ['Vitamin E', 'Light taste'] },
    ],
  },
  {
    id: 'coconut', name: 'Coconut Oil', local: 'Nariyal Tel',
    tagline: 'Light, sweet and pressed from sun-dried copra.',
    tags: ['Wood-pressed', 'Sun-dried copra', 'Multi-use'],
    oil: '#F1E6C2', oilDeep: '#C9B27A',
    seed: 'copra', pod: 'coconut', crack: 'coconut', plant: 'palm',
    leaf: '#5C8F3A', harvestItems: ['coconut'], harvestCount: 9,
    dryFrom: '#FFFDF7', dryTo: '#E8D3A4',
    desc: 'Churned from sun-dried copra in our wooden ghani, with the gentle, sweet aroma of fresh coconut.',
    benefits: ['Rich in medium-chain fatty acids (MCTs)', 'Naturally stable for cooking', 'Doubles as skin and hair care', 'No chemicals, no bleaching'],
    uses: ['South Indian cooking', 'Baking', 'Skin care', 'Hair care'],
    sizes: ['200 ml', '500 ml', '1 L', '5 L'],
    steps: [
      { type: 'harvest', kicker: 'Harvest', title: 'Ripened on the palm', text: 'Only fully mature coconuts are used — they carry the thickest, most oil-rich white kernel.', facts: ['Fully mature nuts', 'Coastal farms'] },
      { type: 'crack', kicker: 'Breaking', title: 'Husked, cracked and scooped', text: 'The fibrous husk is removed, the shell is split in two and the white kernel is scooped out by hand.', facts: ['Hand-processed', 'Fresh kernel'] },
      { type: 'dry', kicker: 'Sun drying', title: 'Sun-dried copra', text: 'Kernel pieces dry slowly under the sun into copra — losing moisture and gaining a rich, nutty character.', facts: ['Sun-dried', 'No sulphur'] },
      { type: 'press', variant: 'ghani', kicker: 'Wood pressing', title: 'Slow-pressed in wood', text: 'The copra is crushed in a wooden ghani at a gentle pace, keeping the oil cool and its natural coconut aroma intact.', facts: ['Below 45 °C', 'Zero solvents'] },
      filterE(), settleE(), bottleE({ text: 'The clear oil is filled into food-grade bottles and sealed. In cool weather it may turn white and solid — that is a sign of purity.' }),
      { type: 'final', kicker: 'Ready', title: 'Pure, light and versatile', text: 'Sweet, clean coconut oil for your kitchen — and for your skin and hair too.', facts: ['Rich in MCTs', 'Multi-use'] },
    ],
  },
];

// ── HAIR OILS ────────────────────────────────────────────────
const hairSteps = (o) => [
  { type: 'harvest', kicker: 'Sourcing', ...o.harvest },
  { type: 'dry', kicker: 'Drying', ...o.dry },
  { type: 'press', variant: 'stone', kicker: 'Grinding', ...o.grind },
  { type: 'infuse', kicker: 'Infusion', ...o.infuse },
  filterH(), settleH(), bottleH(),
  { type: 'final', kicker: 'Ready', ...o.final },
];

const hair = [
  {
    id: 'amla', badge: 'Bestseller', name: 'Amla Hair Oil', local: 'Amla & Coconut',
    tagline: 'Indian gooseberry slow-cooked in cold-pressed coconut oil.',
    tags: ['Ayurvedic', 'Slow-infused', 'Coconut base'],
    oil: '#CDBE62', oilDeep: '#7E7A2A', base: '#F1E7C4',
    herbs: ['amla', 'leaf'], leaf: '#5C8A36', fruit: 'amla', plant: 'bush', plantH: 1.2, paste: '#8E9B3E',
    desc: 'Fresh amla, sun-dried and stone-ground, then slowly cooked into cold-pressed coconut oil the traditional Ayurvedic way.',
    benefits: ['Amla is traditionally used to strengthen hair', 'Nourishes the scalp and adds natural shine', 'Cold-pressed coconut oil base', 'No mineral oil, no synthetic fragrance'],
    uses: ['Hair-fall prone hair', 'Dry scalp', 'Weekly champi', 'All hair types'],
    sizes: ['100 ml', '200 ml', '500 ml'],
    steps: hairSteps({
      harvest: { title: 'Fresh amla, hand-picked', text: 'Firm, bright-green Indian gooseberries are picked at peak season along with tender leaves.', facts: ['Hand-picked', 'Peak season'] },
      dry: { title: 'Sliced and sun-dried', text: 'The fruit is washed, sliced and slowly dried in the sun to concentrate its goodness.', facts: ['Sun-dried', 'Washed clean'] },
      grind: { title: 'Stone-ground to a paste', text: 'Dried amla is ground on stone into a coarse paste — slow grinding keeps it cool.', facts: ['Stone-ground', 'No heat'] },
      infuse: { title: 'Taila paka — the slow cook', text: 'The paste simmers in cold-pressed coconut oil over a low flame for hours, until the oil takes on the herb’s colour and character.', facts: ['Low flame', 'Hours of slow cooking'] },
      final: { title: 'An old ritual, bottled', text: 'Warm a little oil, massage it into the scalp and leave it for an hour — or overnight — before washing.', facts: ['Massage weekly', 'All hair types'] },
    }),
  },
  {
    id: 'bhringraj', name: 'Bhringraj Hair Oil', local: 'Kesharaj · Sesame base',
    tagline: 'The “king of hair” herb, slow-cooked in sesame oil.',
    tags: ['Ayurvedic', 'Sesame base', 'Herbal'],
    oil: '#55722A', oilDeep: '#24360F', base: '#D9A23C',
    herbs: ['bhringraj', 'daisy'], leaf: '#2F5A25', flower: '#F4F1E6', plant: 'bush', plantH: 0.9, paste: '#2F4A1C',
    desc: 'Bhringraj (Eclipta alba) leaves slow-cooked into cold-pressed sesame oil, following the classical taila paka method.',
    benefits: ['Revered in Ayurveda for hair care', 'Helps condition and soften hair', 'Cooling, calming scalp massage', 'Cold-pressed sesame oil base'],
    uses: ['Thinning hair', 'Early greying care', 'Scalp massage', 'Before sleep'],
    sizes: ['100 ml', '200 ml', '500 ml'],
    steps: hairSteps({
      harvest: { title: 'Leaves of the king of hair', text: 'Fresh bhringraj plants are gathered with their tiny white flowers, early in the morning while they are cool and fresh.', facts: ['Fresh-picked', 'Whole plant'] },
      dry: { title: 'Washed and shade-dried', text: 'The leaves are washed and partly dried so they keep their deep green colour.', facts: ['Washed clean', 'Colour retained'] },
      grind: { title: 'Ground into a fresh paste', text: 'The leaves are ground on stone into a smooth, dark-green paste called kalka.', facts: ['Stone-ground', 'Fresh kalka'] },
      infuse: { title: 'Cooked into sesame oil', text: 'The paste is slowly cooked in sesame oil until every drop of moisture is gone and the oil turns a deep green.', facts: ['Low flame', 'Classical method'] },
      final: { title: 'Deep green, deeply calming', text: 'Massage into the scalp before bed for a cooling, relaxing ritual. Wash off in the morning.', facts: ['Cooling', 'Overnight use'] },
    }),
  },
  {
    id: 'onion', badge: 'Trending', name: 'Onion Hair Oil', local: 'Red Onion & Kalonji',
    tagline: 'Red onion and black seed in a light coconut base.',
    tags: ['Red onion', 'Kalonji', 'Coconut base'],
    oil: '#B9792F', oilDeep: '#6B3A12', base: '#F1E7C4',
    herbs: ['onion', 'kalonji'], leaf: '#6E9A3C', plant: 'bush', plantH: 0.9, podsInSoil: true, paste: '#7A3B3F',
    desc: 'Red onions and kalonji (black seed) slow-infused in cold-pressed coconut oil — a modern favourite made the traditional way.',
    benefits: ['Onion is rich in natural sulphur compounds', 'Kalonji is a traditional scalp-care seed', 'Lightweight coconut base', 'No mineral oil, no parabens'],
    uses: ['Hair-fall prone hair', 'Weak roots', 'Dull hair', 'Pre-wash treatment'],
    sizes: ['100 ml', '200 ml', '500 ml'],
    steps: hairSteps({
      harvest: { title: 'Red onions & black seed', text: 'Deep-red onions are pulled from the soil and paired with kalonji seeds from the same season.', facts: ['Red onions', 'Kalonji seeds'] },
      dry: { title: 'Peeled, sliced, dried', text: 'The onions are peeled, sliced and lightly sun-dried; the seeds are cleaned and dried alongside.', facts: ['Sun-dried', 'Hand-peeled'] },
      grind: { title: 'Crushed fresh', text: 'Onion and kalonji are crushed together on stone to open up their natural compounds.', facts: ['Stone-crushed', 'No heat'] },
      infuse: { title: 'Slow-infused in coconut oil', text: 'The crushed mix is cooked gently in cold-pressed coconut oil over a low flame until the oil turns a warm amber.', facts: ['Low flame', 'Slow infusion'] },
      final: { title: 'Strong roots start here', text: 'Massage into the roots, leave on for at least an hour and wash with a mild shampoo.', facts: ['Root massage', '2–3 times a week'] },
    }),
  },
  {
    id: 'almond', name: 'Almond Hair Oil', local: 'Badam Rogan',
    tagline: 'Pure sweet almond oil, pressed cold.',
    tags: ['Cold-pressed', 'Sweet almond', 'Non-sticky'],
    oil: '#EFD48C', oilDeep: '#B58E3A',
    seed: 'almond', pod: 'almondShell', crack: 'almond', herbs: ['almond'], plant: 'bush', plantH: 1.3,
    leaf: '#6C9A4A', flower: '#F7D9E2', harvestItems: ['almondShell'],
    desc: 'Sweet almonds, shelled and slowly pressed — a light, non-sticky oil for hair, scalp and skin.',
    benefits: ['Naturally rich in Vitamin E', 'Light and non-sticky', 'Softens and adds shine', 'Gentle enough for skin care'],
    uses: ['Dry, frizzy hair', 'Split ends', 'Scalp massage', 'Skin care'],
    sizes: ['100 ml', '200 ml', '500 ml'],
    steps: [
      { type: 'harvest', kicker: 'Sourcing', title: 'Sweet almonds from the orchard', text: 'Almonds are harvested when their outer hulls split open and the nuts dry on the branch.', facts: ['Sweet almonds', 'Naturally dried'] },
      { type: 'crack', kicker: 'Shelling', title: 'Shells cracked, kernels freed', text: 'The hard shells are cracked to release the brown-skinned kernels inside.', facts: ['Whole kernels', 'Skins kept on'] },
      { type: 'clean', kicker: 'Sorting', title: 'Sorted and cleaned', text: 'Kernels are sieved and hand-sorted so only whole, sweet almonds are pressed.', facts: ['Hand-sorted', 'Sweet almonds only'] },
      { type: 'press', variant: 'ghani', kicker: 'Cold pressing', title: 'Slowly pressed, never heated', text: 'The kernels are pressed slowly in a wooden ghani, so the oil stays light, pale and full of Vitamin E.', facts: ['Below 45 °C', 'Zero solvents'] },
      filterH({ text: 'The fresh almond oil is filtered through cotton cloth until it runs clear and pale gold.' }),
      settleH({ text: 'The oil rests until it is perfectly clear, light and ready for your hair and skin.' }),
      bottleH({ text: 'Filled and sealed in small batches to keep it fresh.' }),
      { type: 'final', kicker: 'Ready', title: 'Softness in every drop', text: 'Warm a few drops between your palms and smooth over lengths and ends — or massage into the scalp.', facts: ['Light & non-sticky', 'Vitamin E'] },
    ],
  },
  {
    id: 'hibiscus', name: 'Hibiscus Hair Oil', local: 'Gudhal & Curry Leaf',
    tagline: 'Hibiscus flowers and curry leaves in coconut oil.',
    tags: ['Ayurvedic', 'Flower-infused', 'Coconut base'],
    oil: '#A8452E', oilDeep: '#5E1C12', base: '#F1E7C4',
    herbs: ['hibiscus', 'curry'], leaf: '#3E7A2F', flower: '#C9203A', fruit: 'hibiscus', plant: 'bush', plantH: 1.2, paste: '#8A2A2A',
    desc: 'Hibiscus petals and curry leaves — a grandmother’s recipe — slow-cooked into cold-pressed coconut oil.',
    benefits: ['Hibiscus is a classic Ayurvedic hair conditioner', 'Curry leaves are traditionally used for hair care', 'Adds softness and shine', 'Cold-pressed coconut oil base'],
    uses: ['Dry, rough hair', 'Dull hair', 'Weekly massage', 'All hair types'],
    sizes: ['100 ml', '200 ml', '500 ml'],
    steps: hairSteps({
      harvest: { title: 'Petals and leaves, picked fresh', text: 'Red hibiscus flowers and fresh curry leaves are picked in the morning, when they are at their freshest.', facts: ['Morning-picked', 'Whole flowers'] },
      dry: { title: 'Gently dried', text: 'Petals and leaves are washed and dried gently, keeping their colour and fragrance.', facts: ['Gently dried', 'Colour retained'] },
      grind: { title: 'Ground on stone', text: 'Flowers and leaves are ground together into a rich, red-green paste.', facts: ['Stone-ground', 'No heat'] },
      infuse: { title: 'Simmered into coconut oil', text: 'The paste is simmered in cold-pressed coconut oil on a low flame until the oil glows a deep red.', facts: ['Low flame', 'Slow infusion'] },
      final: { title: 'A grandmother’s recipe', text: 'Massage into the scalp and lengths, leave on for an hour and wash off for soft, shiny hair.', facts: ['Softness', 'Natural shine'] },
    }),
  },
  {
    id: 'rosemary', name: 'Rosemary Hair Oil', local: 'Rosemary & Castor',
    tagline: 'Rosemary infused in rich, cold-pressed castor oil.',
    tags: ['Castor base', 'Rosemary', 'Scalp care'],
    oil: '#D9C77E', oilDeep: '#8C7B33', base: '#EEE3B5',
    seed: 'castor', herbs: ['rosemary', 'castor'], leaf: '#56704A', plant: 'bush', plantH: 1.0, paste: '#5A6B3A',
    desc: 'Cold-pressed castor oil, slow-infused with dried rosemary sprigs — a rich, thick oil for deep scalp massages.',
    benefits: ['Castor oil is rich in ricinoleic acid', 'Rosemary is a popular scalp-care herb', 'Thick, deeply conditioning texture', 'No mineral oil, no synthetic fragrance'],
    uses: ['Scalp massage', 'Dry scalp', 'Thick, coarse hair', 'Overnight treatment'],
    sizes: ['100 ml', '200 ml'],
    steps: [
      { type: 'harvest', kicker: 'Sourcing', title: 'Rosemary and castor beans', text: 'Fragrant rosemary sprigs are cut fresh, and ripe castor beans are collected from their spiky pods.', facts: ['Fresh sprigs', 'Ripe beans'] },
      { type: 'dry', kicker: 'Drying', title: 'Dried in the sun', text: 'Rosemary is dried until it crumbles and the castor beans are dried for pressing.', facts: ['Sun-dried', 'Aromatic'] },
      { type: 'press', variant: 'expeller', kicker: 'Cold pressing', title: 'Castor, pressed cold', text: 'Castor beans are slowly cold-pressed in a screw press to give a thick, pale, golden oil.', facts: ['Cold-pressed', 'Zero solvents'] },
      { type: 'infuse', kicker: 'Infusion', title: 'Rosemary, gently infused', text: 'Dried rosemary is warmed gently in the castor oil for hours, so its aroma and goodness pass into the oil.', facts: ['Gentle heat', 'Hours of infusion'] },
      filterH(), settleH(), bottleH(),
      { type: 'final', kicker: 'Ready', title: 'Rich oil for a happy scalp', text: 'Part your hair, massage a few drops into the scalp and leave it overnight. A little goes a long way.', facts: ['Thick & rich', 'Overnight use'] },
    ],
  },
];

// ── FROM SEED TO PLANT ───────────────────────────────────────
// How each plant grows on screen (form = which 3D plant model to grow).
// hero = the ingredient that spins at the start; sow = the seed that goes into the earth.
// unit/max drive the "Day 0 → Day 120" counter.
const GROW = {
  groundnut: { form: 'bush', H: 1.1, stems: 10, tilt: [0.7, 1.1], leaf: [0.26, 0.12], hero: 'peanutPod', sow: 'peanut', flower: { type: 'ball', color: '#F2C230', size: 0.065 }, fruit: { kind: 'peanutPod', mode: 'underground' }, uproot: true, unit: 'Day', max: 120 },
  mustard: { form: 'tall', H: 2.1, branches: 7, leafEvery: 0.08, leaf: [0.44, 0.17], hero: 'silique', sow: 'mustard', flower: { type: 'cluster', color: '#F5D328', size: 0.06 }, fruit: { kind: 'silique', mode: 'along' }, unit: 'Day', max: 110 },
  coconut: { form: 'palm', H: 3.4, hero: 'coconut', sow: 'coconut', fruit: { kind: 'coconut', mode: 'crown' }, unit: 'Year', max: 6 },
  sesame: { form: 'tall', H: 2.0, branches: 4, leaf: [0.38, 0.11], hero: 'capsule', sow: 'sesame', flower: { type: 'bell', color: '#F6DDE8', size: 0.11 }, fruit: { kind: 'capsule', mode: 'along' }, unit: 'Day', max: 95 },
  sunflower: { form: 'sunflower', H: 2.3, hero: 'sunflower', sow: 'sunflower', fruit: { kind: 'sunflower', mode: 'head' }, unit: 'Day', max: 100 },
  amla: { form: 'tree', H: 2.3, leaf: [0.13, 0.05], leafEvery: 0.06, hero: 'amla', sow: 'seed', flower: { type: 'ball', color: '#D9E08A', size: 0.035 }, fruit: { kind: 'amla', mode: 'hang' }, unit: 'Year', max: 4 },
  bhringraj: { form: 'bush', H: 1.0, stems: 11, tilt: [0.45, 0.95], leaf: [0.3, 0.08], hero: 'bhringraj', sow: 'seed', flower: { type: 'daisy' }, fruit: null, fibrous: true, unit: 'Day', max: 60 },
  onion: { form: 'onion', H: 1.1, hero: 'onion', sow: 'kalonji', uproot: true, fibrous: true, unit: 'Day', max: 130 },
  almond: { form: 'tree', H: 2.3, leaf: [0.28, 0.07], hero: 'almondShell', sow: 'almond', flower: { type: 'flower5', color: '#F7D2DD', size: 0.16 }, fruit: { kind: 'almondShell', mode: 'hang' }, unit: 'Year', max: 4 },
  hibiscus: { form: 'bush', H: 1.6, stems: 9, tilt: [0.2, 0.6], leaf: [0.32, 0.17], hero: 'hibiscus', sow: 'seed', flower: { type: 'hibiscus' }, fruit: null, unit: 'Month', max: 8 },
  rosemary: { form: 'bush', H: 1.25, stems: 12, tilt: [0.12, 0.5], leaf: 'needle', hero: 'rosemary', sow: 'seed', flower: { type: 'ball', color: '#9FB3E6', size: 0.03 }, fruit: null, unit: 'Month', max: 12 },
};

const g = (kicker, title, text, facts) => ({ kicker, title, text, facts });
const GROW_COPY = {
  groundnut: [
    g('The seed', 'It all begins with one groundnut', 'Every drop of our oil starts as a single seed — a plump, red-skinned groundnut kernel saved from the last harvest.', ['Native seed', 'Chosen by hand']),
    g('Germination', 'Roots down, shoot up', 'Sown in warm, loose soil, the seed drinks in the rain and swells. A root pushes down first, then a tender shoot climbs toward the sun.', ['5–10 days', 'Warm, loose soil']),
    g('Growing', 'A field turns green', 'With sunshine and monsoon rain, the shoot becomes a low, leafy bush, its roots drawing water and minerals from deep in the earth.', ['Sun & rain', 'Deep roots']),
    g('Flowering', 'Flowers above, nuts below', 'Small yellow flowers bloom — then their stalks (called pegs) bend down and push into the soil, where the pods form underground.', ['Pods grow underground', '~4 months to mature']),
    g('Harvest', 'Pulled from the earth', 'When the pods are mature, the plants are pulled up by hand, pods and all, and left to dry in the sun.', ['Hand-harvested', 'Sun-dried pods']),
  ],
  mustard: [
    g('The seed', 'It begins with a tiny seed', 'A mustard seed is barely 2 mm across, yet it holds everything needed to grow a plant taller than a child.', ['Tiny but mighty', 'Winter crop']),
    g('Germination', 'Roots down, shoot up', 'Sown in cool winter soil, the seed sprouts within days — a thin root dives down while two small leaves open above.', ['3–7 days', 'Cool-season soil']),
    g('Growing', 'Growing tall', 'Through the cool months the plant grows tall and leafy, its roots reaching deep for moisture.', ['Up to 1.5 m', 'Rabi season']),
    g('Flowering', 'Fields of gold', 'Bright yellow flowers carpet the fields, then give way to slender pods packed with seeds.', ['Yellow blossoms', 'Seed-filled pods']),
    g('Harvest', 'Ready when the pods turn brown', 'Once the pods turn brown and the seeds rattle inside, the crop is cut and gathered.', ['Harvested ripe', 'Partner farms']),
  ],
  coconut: [
    g('The seed', 'It begins with a coconut', 'A coconut is itself a seed — one of the largest seeds in the plant world, with its own water supply inside.', ['A seed in a shell', 'Coastal soil']),
    g('Germination', 'A palm is born', 'Planted half-buried in sandy soil, the nut sends roots down and a green shoot up through its husk.', ['3–6 months to sprout', 'Sandy soil']),
    g('Growing', 'Reaching for the sky', 'Over the years the shoot becomes a tall palm, its fronds catching the tropical sun and sea breeze.', ['Years of growth', 'Sun & sea breeze']),
    g('Fruiting', 'Flowers to fruit', 'Clusters of flowers at the crown turn into bunches of green coconuts that ripen for about a year.', ['~12 months to ripen', 'Fully mature nuts']),
    g('Harvest', 'Ripened on the palm', 'Only fully mature coconuts are harvested — they carry the thickest, most oil-rich white kernel.', ['Fully mature', 'Hand-harvested']),
  ],
  sesame: [
    g('The seed', 'It begins with a tiny seed', 'Sesame is one of the oldest oilseed crops in the world — each tiny seed is packed with oil and flavour.', ['Ancient crop', 'Oil-rich seed']),
    g('Germination', 'Roots down, shoot up', 'In warm soil the seed sprouts quickly, sending a root down and a slender shoot up into the light.', ['4–7 days', 'Warm soil']),
    g('Growing', 'Tall, upright stalks', 'The plant grows into a tall, upright stalk with broad leaves, thriving in heat and needing little water.', ['Drought-hardy', 'Up to 1.5 m']),
    g('Flowering', 'Bells and capsules', 'Pale, bell-shaped flowers bloom up the stem and turn into ridged capsules full of seeds.', ['Bell flowers', 'Seed capsules']),
    g('Harvest', 'Cut and stacked to dry', 'When the capsules turn yellow, the stalks are cut and stacked upright to dry in the sun.', ['Hand-cut', 'Sun-dried']),
  ],
  sunflower: [
    g('The seed', 'It begins with a striped seed', 'A single striped sunflower seed holds a plant that will grow taller than you in just a few months.', ['Striped seed', 'Fast grower']),
    g('Germination', 'Roots down, shoot up', 'The seed splits in warm soil; a strong taproot heads down as the shoot pushes its seed-leaves above ground.', ['5–10 days', 'Strong taproot']),
    g('Growing', 'Following the sun', 'Young sunflowers grow fast and turn their buds to follow the sun across the sky.', ['Sun-tracking buds', 'Up to 2 m']),
    g('Flowering', 'A face full of seeds', 'The giant flower opens, its centre packed with over a thousand seeds arranged in perfect spirals.', ['1000+ seeds per head', 'Golden petals']),
    g('Harvest', 'Heads cut when ripe', 'When the back of the head turns yellow-brown and the seeds are plump and dry, the heads are cut.', ['Ripe heads only', 'Sun-dried']),
  ],
  amla: [
    g('The ingredient', 'It begins with amla', 'Amla — Indian gooseberry — is one of Ayurveda’s most treasured fruits. Its story begins with a small seed inside the stone.', ['Ayurvedic fruit', 'Seed from the stone']),
    g('Germination', 'Roots down, shoot up', 'In warm soil the seed wakes up: a root anchors it, and a tiny shoot rises toward the light.', ['Warm soil', 'Patient growth']),
    g('Growing', 'A hardy tree', 'Over the years it grows into a hardy tree with feathery leaves, thriving in dry, sunny land.', ['Drought-hardy', 'Feathery leaves']),
    g('Fruiting', 'Flowers to fruit', 'Tiny greenish flowers turn into round, bright-green gooseberries along the branches.', ['Winter fruit', 'Rich in Vitamin C']),
    g('Harvest', 'Fresh amla, hand-picked', 'Firm, bright-green fruits are picked by hand at peak season along with tender leaves.', ['Hand-picked', 'Peak season']),
  ],
  bhringraj: [
    g('The ingredient', 'It begins with bhringraj', 'Bhringraj — Eclipta alba — is called the “king of hair” in Ayurveda. It starts as a tiny black seed.', ['King of hair', 'Tiny seed']),
    g('Germination', 'Roots down, shoot up', 'Bhringraj loves damp soil — the seed sprouts quickly near water, sending fine roots down.', ['Damp soil', 'Quick to sprout']),
    g('Growing', 'A low, leafy herb', 'It spreads into a low, leafy herb with soft, narrow leaves.', ['Leafy herb', 'Loves moisture']),
    g('Flowering', 'Small white flowers', 'Little white daisy-like flowers appear — a sign the leaves are at their best.', ['White blooms', 'Leaves at their best']),
    g('Harvest', 'Gathered fresh', 'The whole plant is gathered early in the morning while it is cool and fresh.', ['Fresh-picked', 'Whole plant']),
  ],
  onion: [
    g('The ingredient', 'It begins with a red onion', 'Our onion oil starts with deep-red onions — and every onion begins as a tiny black seed.', ['Red onions', 'Black seed']),
    g('Germination', 'Roots down, shoot up', 'The seed sends out fine, fibrous roots and a single green shoot that soon becomes hollow leaves.', ['Fibrous roots', 'Hollow leaves']),
    g('Growing', 'Green leaves above', 'Tall, tubular leaves capture sunlight and feed the plant growing beneath the soil.', ['Sun-fed leaves', 'Cool season']),
    g('Bulbing', 'The bulb swells underground', 'As the days lengthen, the base of the plant swells into a layered red bulb, hidden in the earth.', ['Grows underground', 'Layer by layer']),
    g('Harvest', 'Pulled from the soil', 'When the leaves fall over, the onions are pulled from the soil and left to cure in the sun.', ['Hand-pulled', 'Sun-cured']),
  ],
  almond: [
    g('The ingredient', 'It begins with an almond', 'An almond is the seed of the almond tree — and from one seed grows a tree that gives fruit for decades.', ['A seed itself', 'Long-lived tree']),
    g('Germination', 'Roots down, shoot up', 'Planted in well-drained soil, the almond cracks open, sending a deep taproot down and a shoot up.', ['Deep taproot', 'Well-drained soil']),
    g('Growing', 'A young orchard tree', 'Over the years the sapling grows into a branching tree with long, narrow leaves.', ['Years of growth', 'Sunny orchards']),
    g('Flowering', 'Pink blossoms', 'In early spring the tree is covered in pale pink blossoms, which become fuzzy green fruits holding the nut.', ['Spring blossoms', 'Nut inside the hull']),
    g('Harvest', 'Sweet almonds from the orchard', 'Almonds are harvested when their outer hulls split open and the nuts dry on the branch.', ['Sweet almonds', 'Naturally dried']),
  ],
  hibiscus: [
    g('The ingredient', 'It begins with hibiscus', 'The deep-red hibiscus — gudhal — is a classic Ayurvedic hair flower. It starts as a small brown seed.', ['Gudhal flower', 'Ayurvedic classic']),
    g('Germination', 'Roots down, shoot up', 'The seed sprouts in warm, moist soil and quickly puts out its first glossy leaves.', ['Warm soil', 'Glossy leaves']),
    g('Growing', 'A leafy shrub', 'It grows into a bushy shrub with broad, glossy leaves, alongside fresh curry-leaf plants.', ['Bushy shrub', 'Curry leaves too']),
    g('Flowering', 'Red blooms open', 'Large red flowers open every morning — each lasts only a day or two.', ['Morning blooms', 'Deep red petals']),
    g('Harvest', 'Picked fresh at dawn', 'Flowers and curry leaves are picked in the morning, when they are at their freshest.', ['Morning-picked', 'Whole flowers']),
  ],
  rosemary: [
    g('The ingredient', 'It begins with rosemary', 'Fragrant rosemary is the star of this oil, infused into cold-pressed castor. It starts as a tiny seed.', ['Fragrant herb', 'Castor base']),
    g('Germination', 'Roots down, shoot up', 'Rosemary is slow to sprout — the seed takes its time before a fine root and shoot appear.', ['Slow to sprout', 'Light soil']),
    g('Growing', 'Needle-leaf shrub', 'It grows into a woody shrub covered in fragrant, needle-like leaves.', ['Woody stems', 'Aromatic leaves']),
    g('Flowering', 'Little blue flowers', 'Tiny pale-blue flowers appear along the stems, loved by bees.', ['Pale-blue blooms', 'Loved by bees']),
    g('Harvest', 'Sprigs cut fresh', 'Fragrant sprigs are cut by hand, and ripe castor beans are gathered from their spiky pods.', ['Hand-cut sprigs', 'Ripe castor beans']),
  ],
};

for (const P of [...edible, ...hair]) {
  P.grow = GROW[P.id];
  const copy = GROW_COPY[P.id];
  if (!P.grow || !copy) continue;
  const stages = ['seed', 'sprout', 'grow', 'bloom', 'harvest'];
  const growSteps = stages.map((stage, i) => ({ type: 'grow', stage, ...copy[i] }));
  P.steps = [...growSteps, ...P.steps.filter((s) => s.type !== 'harvest')];
}

export const PRODUCTS = { edible, hair };

// ── "Why it's different": drag-to-compare panel ─────────────────
// [headline, detail] pairs. General industry practice, not lab results — check before going live.
export const COMPARE = {
  edible: {
    eyebrow: 'Why wood-pressed',
    title: 'Same seed. <em>Two very different oils.</em>',
    ours: {
      name: 'Wood-pressed', sub: 'Kachi ghani · the way we make it', oil: '#E0A12A', deep: '#9C5A0C', temp: 45,
      points: [
        ['Below 45 °C', 'A slow wooden ghani — the oil never gets hot.'],
        ['Nothing added', 'Just seeds and pressure. No solvents, no bleach.'],
        ['Aroma & colour kept', 'Natural flavour, colour and vitamin E stay in.'],
        ['A little cloudy', 'Fine natural sediment — a sign nothing was stripped.'],
      ],
    },
    theirs: {
      name: 'Refined', sub: 'How most factory oil is made', oil: '#F4E9A6', deep: '#D9C46A', temp: 220,
      points: [
        ['Over 200 °C', 'Heated hard while refining and deodorising.'],
        ['Solvents & bleach', 'Often extracted with hexane, then bleached.'],
        ['Stripped bare', 'Deodorised until most aroma and colour is gone.'],
        ['Crystal clear', 'Looks uniform — because so much was removed.'],
      ],
    },
  },
  hair: {
    eyebrow: 'Why slow-infused',
    title: 'Real herbs, <em>cooked in slowly.</em>',
    ours: {
      name: 'Slow-infused', sub: 'Taila paka · the way we make it', oil: '#B39A3A', deep: '#5E5214', temp: 70, tempLabel: 'Low flame',
      points: [
        ['Hours on a low flame', 'Whole herbs simmer in the oil until it takes in their goodness.'],
        ['Cold-pressed base', 'Coconut, sesame or castor oil pressed without heat.'],
        ['Nothing synthetic', 'No mineral oil, no added fragrance or colour.'],
        ['Smells of herbs', 'Earthy and herbal — because that is what it is made of.'],
      ],
    },
    theirs: {
      name: 'Mass-market', sub: 'What many store-bought oils are', oil: '#C8E26A', deep: '#8DB43A', temp: 25, tempLabel: 'Mixed cold',
      points: [
        ['Minutes, not hours', 'Often blended cold with a dash of herb extract.'],
        ['Mineral-oil base', 'Many use light liquid paraffin as the base oil.'],
        ['Perfumed', 'Fragrance and colour added to smell and look “herbal”.'],
        ['Bright & uniform', 'Consistent every time — mostly thanks to additives.'],
      ],
    },
  },
};

// ── How to use: kitchen uses / the champi ritual ─────────────────
// icon: tadka | fry | jar | drizzle | warm | part | massage | rest
export const RITUALS = {
  edible: {
    eyebrow: 'In your kitchen',
    title: 'Cook the way <em>it was always done.</em>',
    steps: false,
    items: [
      { icon: 'tadka', title: 'Tadka', text: 'Heat a spoon of oil, crackle mustard seeds, cumin and curry leaves, pour over dal. That sizzle is the whole point.', tip: 'Groundnut · mustard · sesame' },
      { icon: 'fry', title: 'Deep frying', text: 'A high smoke point keeps pakoras and puris crisp and light instead of greasy.', tip: 'Groundnut · coconut · mustard' },
      { icon: 'jar', title: 'Pickling', text: 'Pungent mustard oil is the classic base for achaar — it flavours and it preserves.', tip: 'Heat to smoking, cool, then use' },
      { icon: 'drizzle', title: 'Raw drizzle', text: 'A spoon of sesame oil over idli podi, or coconut oil over hot rice — unrefined oil tastes of the seed.', tip: 'Sesame · coconut' },
    ],
  },
  hair: {
    eyebrow: 'The champi ritual',
    title: 'Fifteen minutes, <em>once or twice a week.</em>',
    steps: true,
    items: [
      { icon: 'warm', title: 'Warm it', text: 'Stand the bottle in a bowl of warm water for a few minutes. Warm oil spreads and soaks in better.', tip: 'Warm, never hot' },
      { icon: 'part', title: 'Part & apply', text: 'Part your hair into sections and dab oil along the scalp with your fingertips.', tip: '1–2 teaspoons for most hair' },
      { icon: 'massage', title: 'Massage', text: 'Slow circles with the pads of your fingers for 5–10 minutes, then work the rest through the lengths.', tip: 'Fingertips, never nails' },
      { icon: 'rest', title: 'Rest & wash', text: 'Leave it on for at least an hour — or overnight — then wash with a mild shampoo.', tip: 'Shampoo before you wet it fully' },
    ],
  },
};

// ── "Find your oil" — three taps to a recommendation ─────────────
// Each answer adds points to products (by id); the highest total wins.
export const FINDER = {
  edible: {
    eyebrow: 'Oil finder',
    title: 'Not sure which oil? <em>Three taps.</em>',
    questions: [
      { q: 'What do you cook most?', options: [
        ['Fried snacks & puris', { groundnut: 3, mustard: 1 }],
        ['Everyday dal & sabzi', { groundnut: 2, sunflower: 2, sesame: 1 }],
        ['South Indian food', { coconut: 3, sesame: 2 }],
        ['Light, everyday meals', { sunflower: 3, sesame: 1 }],
      ] },
      { q: 'How should it taste?', options: [
        ['Bold & pungent', { mustard: 3 }],
        ['Nutty & warm', { groundnut: 2, sesame: 2 }],
        ['Light, barely there', { sunflower: 3 }],
        ['Sweet & aromatic', { coconut: 3 }],
      ] },
      { q: 'Anything special?', options: [
        ['High-heat cooking', { groundnut: 2, mustard: 1, coconut: 1 }],
        ['Oil pulling & massage', { sesame: 3, coconut: 1 }],
        ['Pickles & achaar', { mustard: 3 }],
        ['One oil for everything', { groundnut: 2, sunflower: 2 }],
      ] },
    ],
  },
  hair: {
    eyebrow: 'Oil finder',
    title: 'Find your ritual <em>in three taps.</em>',
    questions: [
      { q: 'What’s your main hair worry?', options: [
        ['Hair fall', { onion: 3, amla: 2 }],
        ['Dryness & frizz', { almond: 3, hibiscus: 2 }],
        ['Thinning or early greys', { bhringraj: 3, amla: 1 }],
        ['Dry, itchy scalp', { rosemary: 3, amla: 1 }],
      ] },
      { q: 'Your hair is…', options: [
        ['Fine & straight', { almond: 2, amla: 1 }],
        ['Wavy', { hibiscus: 2, onion: 1 }],
        ['Thick & coarse', { rosemary: 2, bhringraj: 1 }],
        ['Not sure', { amla: 1, hibiscus: 1 }],
      ] },
      { q: 'How will you use it?', options: [
        ['An hour before washing', { onion: 2, amla: 1 }],
        ['Overnight', { rosemary: 2, bhringraj: 2 }],
        ['A light touch on the ends', { almond: 3 }],
        ['Weekly champi', { hibiscus: 2, amla: 2 }],
      ] },
    ],
  },
};

// ── Questions customers ask ──────────────────────────────────────
// TODO: confirm shelf life and delivery details for your business.
export const FAQ = {
  edible: [
    ['What does “wood-pressed” mean?', 'The seeds are crushed in a traditional wooden ghani (chekku / kolhu) that turns slowly, so the oil is squeezed out without high heat or chemicals. It is also called kachi ghani or cold-pressed oil.'],
    ['Why does the oil look a little cloudy?', 'Unrefined oil keeps fine natural particles from the seed. They slowly settle at the bottom — that is normal and harmless. Refined oils look crystal clear because they have been filtered, bleached and deodorised.'],
    ['Can I deep-fry with it?', 'Yes. Groundnut, coconut and mustard oil are traditional frying oils, and sunflower oil is great for everyday light frying.'],
    ['How should I store it, and for how long?', 'Keep the bottle tightly closed, away from sunlight and the stove. Unrefined oils are best used within 9–12 months of pressing.'],
    ['Can I watch the oil being made?', 'Yes — that is the whole idea! We churn our own oil every day at our store opposite to Venkataramana Temple, Ananth Nagar, Electronic City. Come see to believe, and buy. (Bring our pamphlet along for a special discount.)'],
    ['Do you deliver?', 'Message us on WhatsApp with your area and the oils you would like — we will confirm the price and delivery.'],
  ],
  hair: [
    ['How often should I oil my hair?', 'Once or twice a week suits most people. Very dry hair can take it a little more often.'],
    ['Should I warm the oil first?', 'Yes, gently. Stand the bottle in warm water for a few minutes — warm oil spreads and absorbs better. Never microwave it.'],
    ['How long should I leave it on?', 'At least an hour before washing. Leaving it on overnight is fine for most hair types.'],
    ['Will it suit my hair?', 'Our oils suit most hair types. If you have sensitive skin, do a small patch test on your inner arm first.'],
    ['Where can I buy them?', 'At our store opposite to Venkataramana Temple, Ananth Nagar, Electronic City, Bengaluru — or message us on WhatsApp.'],
    ['Do you deliver?', 'Message us on WhatsApp with your area and the oils you would like — we will confirm the price and delivery.'],
  ],
};

export const MODES = {
  edible: {
    label: 'Edible Oils',
    title: 'Choose an oil to see <em>how it’s made</em>',
    promiseTitle: 'Real oil. Real nutrition. <em>Real health.</em>',
    sub: 'Every bottle is churned slowly from whole seeds in our wooden ghani — no heat, no chemicals, nothing refined away.',
    // The five promises from the pamphlet. icon: leaf | flaskX | heart | drop | sprout | bottleX | flame
    promise: [
      { icon: 'leaf', title: '100% Natural', text: 'Whole seeds and slow pressure. Nothing else goes in.' },
      { icon: 'flaskX', title: 'No Chemicals', text: 'No solvents, no bleach, no preservatives, no blending.' },
      { icon: 'heart', title: 'Better Nutrition', text: 'Slow, cool churning keeps the natural vitamins and antioxidants in.' },
      { icon: 'drop', title: 'Rich in Good Fats', text: 'Naturally full of the MUFA and PUFA your body needs.' },
      { icon: 'sprout', title: 'Authentic Traditional Process', text: 'The wooden ghani our grandparents trusted, churned every day.' },
    ],
  },
  hair: {
    label: 'Hair Oils',
    title: 'Pick a ritual to see <em>how it’s made</em>',
    promiseTitle: 'Nothing added. <em>Nothing taken away.</em>',
    sub: 'Real herbs, slow-cooked into cold-pressed oils using the classical Ayurvedic taila paka method.',
    promise: [
      { icon: 'leaf', title: '100% Natural', text: 'Real herbs, flowers and fruits. Nothing synthetic.' },
      { icon: 'bottleX', title: 'No Mineral Oil', text: 'No paraffin, no parabens, no added fragrance or colour.' },
      { icon: 'flame', title: 'Slow-infused', text: 'Hours on a low flame, the classical taila paka way.' },
      { icon: 'drop', title: 'Wood-pressed Base', text: 'Coconut, sesame or castor oil pressed without heat.' },
      { icon: 'sprout', title: 'Authentic Traditional Process', text: 'Ayurvedic recipes, made the patient way.' },
    ],
  },
};
