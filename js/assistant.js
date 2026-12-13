// ─────────────────────────────────────────────────────────────
//  Gubbi — the site's oil guide (the chat in the corner).
//  “Gubbi” is Kannada for sparrow. Everything Gubbi knows and says lives in this file:
//  edit the answers in TOPICS below. Product names, sizes and facts come from data.js.
//
//  It runs entirely in the visitor's browser: no server, no API key, nothing sent anywhere.
//  It reads what the visitor typed (or said), works out what they need, and every answer
//  ends at an oil they can add to their order — helpful first, and always honest:
//  no oil is ever promised to melt fat, cure anything or regrow hair.
// ─────────────────────────────────────────────────────────────
import { BRAND, PRODUCTS, FAQ, FINDER, RITUALS } from './data.js';

const EDIBLE = PRODUCTS.edible, HAIR = PRODUCTS.hair, ALL = [...EDIBLE, ...HAIR];
const byId = (id) => ALL.find((p) => p.id === id);
const modeOf = (P) => (HAIR.includes(P) ? 'hair' : 'edible');
const short = (P) => P.name.replace(/( Hair)? Oil$/, '');
const lowerFirst = (s) => (/^(South|Sarson|Bengali|Kerala)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const litres = (s) => { const m = /([\d.]+)\s*(ml|l)\b/i.exec(s); return m ? +m[1] * (m[2].toLowerCase() === 'ml' ? 0.001 : 1) : 0; };

// ── how much oil a home uses (for size advice) ──────────────────
// Cooking: about ½ litre per person a month (a common guideline in India). Hair: ~2 champis a week ≈ 80 ml a month.
const PER_PERSON = { edible: 0.5, hair: 0.08 };
const MAX_MONTHS = 5; // suggest the biggest pack that is still used up within ~5 months (unrefined oil keeps 9–12)
export function suggestSize(P, people) {
  const mode = modeOf(P);
  if (!people) {
    const def = mode === 'hair' ? '200 ml' : '1 L';
    return P.sizes.includes(def) ? def : P.sizes[0];
  }
  const monthly = people * PER_PERSON[mode];
  let pick = P.sizes[0];
  for (const s of P.sizes) if (litres(s) && litres(s) / monthly <= MAX_MONTHS) pick = s;
  return pick;
}
function lastsFor(size, people, mode) {
  const m = litres(size) / (people * PER_PERSON[mode]);
  if (m < 1.6) return `about ${Math.max(2, Math.round(m * 4.3))} weeks`;
  return `about ${Math.round(m)} months`;
}

// ── words Gubbi understands for each oil (English, Hindi, Kannada, Tamil, Telugu…) ──
const ALIASES = {
  groundnut: ['groundnut', 'ground nut', 'groundnuts', 'peanut', 'peanuts', 'mungfali', 'moongfali', 'moongphali', 'mungphali', 'singdana', 'shenga', 'kadalekai', 'kadalekayi', 'kadle', 'verkadalai', 'palli'],
  mustard: ['mustard', 'sarson', 'sarso', 'sarsoon', 'sarsom', 'sasive'],
  sesame: ['sesame', 'til', 'gingelly', 'gingili', 'ellu', 'nuvvulu', 'nuvvula', 'nallennai', 'nalla ennai', 'sesam'],
  sunflower: ['sunflower', 'sun flower', 'surajmukhi', 'suryamukhi', 'sooryakanthi'],
  coconut: ['coconut', 'nariyal', 'copra', 'kopra', 'kobbari', 'thengai', 'thenga', 'tengina', 'khobra'],
  amla: ['amla', 'aamla', 'amalaki', 'gooseberry', 'nellikai', 'nellikkai', 'usirikaya', 'awla', 'avla'],
  bhringraj: ['bhringraj', 'bringraj', 'bhringaraj', 'bringaraj', 'kesharaj', 'eclipta', 'bhangra'],
  onion: ['onion', 'onions', 'pyaz', 'pyaaz', 'kanda', 'kalonji', 'black seed', 'nigella', 'eerulli'],
  almond: ['almond', 'almonds', 'badam', 'badaam', 'rogan'],
  hibiscus: ['hibiscus', 'gudhal', 'gurhal', 'jaswand', 'dasavala', 'mandaram', 'curry leaf', 'curry leaves', 'kadi patta', 'karivepaku'],
  rosemary: ['rosemary', 'castor', 'arandi', 'erandi', 'haralu'],
};
const HAIR_CUES = ['hair', 'hairs', 'scalp', 'baal', 'baalon', 'balon', 'bal', 'champi', 'dandruff', 'frizz', 'frizzy', 'hairfall', 'beard', 'kesh', 'roots', 'shampoo', 'conditioner', 'split ends', 'grey', 'gray', 'greying', 'bald', 'kudalu', 'mudi'];
const COOK_CUES = ['cook', 'cooking', 'fry', 'frying', 'fried', 'tadka', 'food', 'dish', 'dishes', 'recipe', 'kitchen', 'sabzi', 'sabji', 'curry', 'eat', 'eating', 'edible', 'meal', 'meals', 'diet', 'weight', 'heart', 'cholesterol', 'tiffin', 'chapati', 'roti', 'dosa', 'pickle', 'achaar', 'baking', 'salad'];

// ── the topics ──────────────────────────────────────────────────
// k: words/phrases that point to the topic (a trailing * matches any ending). mode: which range it belongs to.
// recs: the oils to show, each with the one-line reason on its card. text → cards → after (a tip) → chips.
// Chips are quick replies; a chip with `act` does something (add to order, open the journey…).
const T = (o) => o;
const TOPICS = [
  // ── cooking ──
  T({
    id: 'weight', mode: 'edible', label: 'weight loss',
    k: ['weight', 'weight loss', 'lose weight', 'losing weight', 'reduce weight', 'reducing weight', 'weightloss', 'fat loss', 'lose fat', 'burn fat', 'belly fat', 'belly', 'tummy', 'slim', 'slimming', 'diet', 'dieting', 'obese', 'obesity', 'overweight', 'calorie', 'calories', 'low calorie', 'vajan', 'wajan', 'vazan', 'motapa', 'mota', 'moti', 'patla', 'fitness', 'gym', 'lean'],
    text: 'Honest answer first: **no oil melts fat** — every oil has about 120 calories a tablespoon. What really helps is using *less*, and making that little count.\n\nThat’s where wood-pressed oil wins: it’s full of real flavour, so you don’t need to pour as much. My picks for you:',
    recs: [['mustard', 'Rich in MUFA and omega-3 — and so bold that a little goes a long way'], ['groundnut', 'MUFA-rich and stable at high heat, so it doesn’t break down while you cook']],
    after: 'Tip: about **½ litre per person a month** is a sensible limit. Cook with a spoon — never pour straight from the bottle.',
    chips: ['Is coconut oil good for weight loss?', 'Which size for one person?', 'How is mustard oil made?'],
  }),
  T({
    id: 'mct', mode: 'edible', label: 'weight loss', need: 'coconut', w: 1.7,
    k: ['weight', 'weight loss', 'lose weight', 'reduce weight', 'diet', 'keto', 'mct', 'mcts', 'fat', 'fat loss', 'slim', 'calorie', 'calories'],
    text: 'Coconut oil’s **MCTs** are burned quickly for energy — that’s why it turns up in keto diets. But it’s still mostly saturated fat, so the smart way is: coconut oil for the dishes that need it, in moderation, and a MUFA-rich oil for everyday cooking.',
    recs: [['coconut', 'Sweet, sun-dried copra flavour — for South Indian dishes and baking'], ['groundnut', 'MUFA-rich — your everyday and frying oil']],
    after: 'Rotating two oils like this is exactly what nutrition experts in India recommend.',
    chips: [{ label: 'Add both to my order', act: { type: 'addLast' } }, 'Which size for one person?', 'How is coconut oil made?'],
  }),
  T({
    id: 'heart', mode: 'edible', label: 'a healthy heart',
    k: ['heart', 'cholesterol', 'bp', 'blood pressure', 'hypertension', 'cardiac', 'triglycerides', 'artery', 'arteries', 'diabetes', 'diabetic', 'sugar', 'blood sugar', 'healthy', 'healthiest', 'health', 'good fat', 'good fats', 'omega', 'omega 3', 'nutrition', 'nutritious', 'senior', 'elderly', 'old age', 'parents'],
    text: 'For a heart-friendly kitchen, dietitians usually say three things: pick oils rich in **good fats (MUFA & PUFA)**, use less of them, and **rotate two oils** instead of living on one — India’s National Institute of Nutrition recommends combining oils for a better balance. A pair that works beautifully:',
    recs: [['groundnut', 'MUFA-rich — your everyday and frying oil'], ['mustard', 'Omega-3 (ALA) + MUFA — for tadka, sabzi and pickles']],
    after: 'If you’re being treated for heart disease or diabetes, go by your doctor’s advice on how much oil to use.',
    chips: [{ label: 'Add both to my order', act: { type: 'addLast' } }, 'Which size for a family of 4?', 'What does wood-pressed mean?'],
  }),
  T({
    id: 'fry', mode: 'edible', label: 'frying',
    k: ['fry', 'frying', 'deep fry', 'deep frying', 'fried', 'pakora', 'pakoras', 'pakoda', 'pakodas', 'bhajji', 'bajji', 'bhaji', 'bonda', 'vada', 'vadai', 'puri', 'puris', 'poori', 'pooris', 'samosa', 'samosas', 'chips', 'murukku', 'chakli', 'high heat', 'smoke point', 'crispy', 'crisp', 'snacks', 'snack', 'namkeen', 'jalebi', 'bhatura', 'kachori', 'fryer'],
    text: 'For frying you want an oil with a **high smoke point** that stays stable when it’s really hot — that’s what makes pakoras crisp instead of greasy. My pick:',
    recs: [['groundnut', 'The classic Indian frying oil — high smoke point, lovely nutty taste'], ['coconut', 'Naturally stable — perfect for banana chips and South Indian snacks']],
    after: 'Tip: don’t keep re-frying in the same oil. Use it once more in a sabzi, then let it go.',
    chips: ['Which size should I take?', 'Groundnut vs sunflower?', 'How is groundnut oil made?'],
  }),
  T({
    id: 'everyday', mode: 'edible', label: 'everyday cooking', w: 0.8,
    k: ['everyday', 'every day', 'daily', 'daily cooking', 'regular', 'regular cooking', 'dal', 'daal', 'sabzi', 'sabji', 'subzi', 'curry', 'curries', 'roti', 'paratha', 'parathas', 'chapati', 'home food', 'home cooking', 'normal cooking', 'general', 'all purpose', 'one oil', 'all rounder', 'everything', 'family cooking', 'cooking oil', 'cook', 'cooking', 'gravy', 'biryani', 'rice', 'pulao', 'upma', 'poha', 'tadka'],
    text: 'For everyday dal, sabzi and parathas you want an easy-going oil that still tastes of something. Two favourites:',
    recs: [['groundnut', 'Nutty all-rounder — frying, tadka, sabzi, all of it'], ['sunflower', 'Light and mild, for when you don’t want the oil to show']],
    after: 'Lots of homes keep groundnut for daily cooking and a small bottle of mustard or sesame for tadka — rotating two oils is better for you anyway.',
    chips: ['Which size for my family?', 'Groundnut vs sunflower?', 'How is groundnut oil made?'],
  }),
  T({
    id: 'south', mode: 'edible', label: 'South Indian food',
    k: ['south indian', 'dosa', 'dosas', 'idli', 'idly', 'sambar', 'sambhar', 'chutney', 'chutneys', 'podi', 'gunpowder', 'kerala', 'tamil', 'andhra', 'karnataka', 'kannadiga', 'rasam', 'avial', 'aviyal', 'appam', 'puttu', 'payasam', 'kuzhambu', 'puliyogare', 'bisibele', 'bisi bele', 'palya', 'thoran', 'poriyal', 'mangalore', 'udupi'],
    text: 'South Indian kitchens run on two oils — and we churn both:',
    recs: [['sesame', 'Gingelly / nalla ennai — for idli podi, chutneys, kuzhambu and puliyogare'], ['coconut', 'For Kerala-style dishes, avial, and a drizzle on hot rice']],
    after: 'Our coconut oil is pressed from sun-dried copra in the wooden ghani — it actually smells of coconut.',
    chips: ['Which size should I take?', 'How is sesame oil made?', 'Where is your store?'],
  }),
  T({
    id: 'pickle', mode: 'edible', label: 'pickles',
    k: ['pickle', 'pickles', 'achaar', 'achar', 'aachar', 'mango pickle', 'lime pickle', 'bengali', 'bengal', 'fish', 'fish curry', 'fish fry', 'machli', 'macher jhol', 'sarson ka saag', 'saag', 'punjabi', 'bihari', 'litti', 'kasundi', 'marinade', 'marinate', 'pungent', 'jhal', 'mustard greens', 'north indian'],
    text: 'For pickles there’s really one answer — **kachi ghani mustard oil**. Its natural pungency flavours the achaar and helps keep it.',
    recs: [['mustard', 'Pressed cold in our wooden ghani — the real sharp, eye-watering kick']],
    after: 'For achaar: heat the oil till it just starts to smoke, let it cool completely, then mix in your spices. That mellows the raw bite.',
    chips: ['Which size should I take?', 'How is mustard oil made?', 'Mustard vs groundnut?'],
  }),
  T({
    id: 'light', mode: 'edible', label: 'light cooking',
    k: ['bake', 'baking', 'cake', 'cakes', 'cookies', 'brownie', 'brownies', 'muffins', 'salad', 'salads', 'light', 'mild', 'neutral', 'no smell', 'no taste', 'smell', 'odourless', 'odorless', 'continental', 'pasta', 'stir fry', 'sandwich', 'saute', 'grilling', 'light food', 'bland'],
    text: 'For baking, salads and light cooking you want an oil that stays in the background:',
    recs: [['sunflower', 'Light colour, mild taste — won’t overpower a cake or a salad'], ['coconut', 'Sweet and aromatic — lovely in baking']],
    after: 'Wood-pressed sunflower still tastes faintly of the seed — that’s the flavour and Vitamin E that refining strips out.',
    chips: ['Which size should I take?', 'Groundnut vs sunflower?', 'How is sunflower oil made?'],
  }),
  T({
    id: 'kids', mode: 'edible', label: 'children',
    k: ['kid', 'kids', 'child', 'children', 'baby', 'babies', 'toddler', 'school', 'tiffin', 'lunchbox', 'lunch box', 'son', 'daughter', 'pregnant', 'pregnancy', 'new mom', 'growing kids', 'infant'],
    text: 'When you’re cooking for little ones, simple and natural is the way — no solvents, no bleach, nothing refined away. For everyday food:',
    recs: [['groundnut', 'Mild, nutty and familiar — kids like the taste'], ['coconut', 'Gentle — a traditional favourite for cooking and for baby massage']],
    after: 'For babies under a year, or anyone with a nut allergy, check with your doctor first — cold-pressed groundnut oil keeps the peanut’s natural proteins.',
    chips: ['Which size for my family?', 'Where is your store?', 'What does wood-pressed mean?'],
  }),
  T({
    id: 'body', mode: 'edible', label: 'massage and skin',
    k: ['massage', 'body massage', 'abhyanga', 'skin', 'dry skin', 'glowing skin', 'oil pulling', 'pulling', 'gargle', 'mouth', 'teeth', 'gums', 'winter', 'cracked heels', 'heels', 'lips', 'joint', 'joints', 'joint pain', 'knee', 'knees', 'aches', 'body pain', 'muscle', 'sore', 'face', 'moisturiser', 'moisturizer', 'baby massage'],
    text: 'Our kitchen oils are pure enough to go on your skin too — that’s the old way. For massage and oil pulling:',
    recs: [['sesame', 'Warming — the traditional oil for abhyanga and oil pulling'], ['coconut', 'Light and soothing for dry skin and baby massage']],
    after: 'For real joint pain a warm oil massage can feel lovely — but do see a doctor if it keeps hurting.',
    chips: ['How is sesame oil made?', 'Something for my hair too?', 'Which size should I take?'],
  }),

  // ── hair ──
  T({
    id: 'hairfall', mode: 'hair', label: 'hair fall',
    k: ['hair fall', 'hairfall', 'hair loss', 'hairloss', 'losing hair', 'hair falling', 'falling', 'fall', 'hair breakage', 'breakage', 'breaking', 'shedding', 'baal jhad', 'baal jhadna', 'jhadna', 'jhad', 'girna', 'baal girna', 'weak hair', 'weak roots', 'roots', 'comb', 'pillow', 'strong hair', 'stronger', 'strengthen', 'strength', 'postpartum'],
    text: 'Hair fall is one of the most common worries. No oil can stop it overnight, but a regular warm-oil massage keeps the roots nourished and cuts down breakage. Two of ours are made for exactly this:',
    recs: [['onion', 'Red onion + kalonji — massage into the roots 2–3 times a week'], ['amla', 'Amla slow-cooked in coconut oil — traditionally used to strengthen hair']],
    after: 'If you’re suddenly losing a lot of hair, see a dermatologist — stress, diet or thyroid are often behind it.',
    chips: ['How do I apply it?', 'Which size should I take?', 'How is onion oil made?'],
  }),
  T({
    id: 'scalp', mode: 'hair', label: 'an itchy scalp',
    k: ['dandruff', 'flakes', 'flaky', 'flaking', 'itchy', 'itching', 'itch', 'khujli', 'dry scalp', 'scalp', 'rusi', 'scalp care', 'irritation', 'scalp itch', 'oily scalp', 'buildup', 'build up', 'seborrheic', 'fungal'],
    text: 'For a dry, itchy scalp a light massage helps — and wash it out within a few hours so the oil doesn’t sit on the flakes.',
    recs: [['rosemary', 'Rosemary in castor oil — a few drops, worked into the scalp'], ['amla', 'A gentle coconut-based oil for regular care']],
    after: 'If the flakes are thick or the scalp is red and sore, a dermatologist can check whether it’s fungal — oil alone won’t fix that.',
    chips: ['How do I apply it?', 'Which size should I take?', 'How is rosemary oil made?'],
  }),
  T({
    id: 'grey', mode: 'hair', label: 'greying',
    k: ['grey', 'gray', 'greys', 'grays', 'greying', 'graying', 'grey hair', 'white hair', 'white hairs', 'safed', 'safed baal', 'premature', 'premature greying', 'early grey', 'colour', 'color', 'dye', 'mehendi', 'mehndi', 'henna', 'black hair', 'darken', 'darker', 'pigment'],
    text: 'Straight talk: early greys are mostly genetics and stress — **no oil can turn white hair black again**, whatever the ads say. What Ayurveda has always used for greying care is **bhringraj**, the “king of hair”:',
    recs: [['bhringraj', 'Slow-cooked into sesame oil — a calming overnight scalp massage'], ['amla', 'Amla — the other classic for greying care']],
    after: 'Eat well, sleep well and oil regularly — that’s the honest routine.',
    chips: ['How do I apply it?', 'Which size should I take?', 'How is bhringraj oil made?'],
  }),
  T({
    id: 'dry', mode: 'hair', label: 'dry, frizzy hair',
    k: ['dry hair', 'dry', 'dryness', 'frizzy', 'frizz', 'rough', 'rough hair', 'split ends', 'splitends', 'split', 'ends', 'damaged', 'damage', 'straightened', 'straightening', 'smoothening', 'keratin', 'coloured hair', 'colored hair', 'bleached', 'heat damage', 'brittle', 'tangles', 'tangled', 'curly', 'curls', 'wavy', 'unmanageable', 'humidity', 'swimming'],
    text: 'Dry, frizzy hair needs softness on the lengths more than anything. My picks:',
    recs: [['almond', 'Light, non-sticky, Vitamin E — smooth a few drops over the ends'], ['hibiscus', 'Hibiscus + curry leaf — a weekly softening massage']],
    after: 'Tip: put a little oil on the ends *before* you shampoo — it stops them drying out in the wash.',
    chips: ['How do I apply it?', 'Which size should I take?', 'Almond vs hibiscus?'],
  }),
  T({
    id: 'growth', mode: 'hair', label: 'hair growth',
    k: ['growth', 'grow', 'growing', 'hair growth', 'regrow', 'regrowth', 'thin', 'thin hair', 'thinning', 'thinning hair', 'bald', 'baldness', 'balding', 'patch', 'patches', 'bald patch', 'volume', 'thicker', 'thick hair', 'thickness', 'long hair', 'longer', 'length', 'density', 'receding', 'hairline', 'new hair', 'scalp massage'],
    text: 'Honest bit: **no oil can guarantee regrowth**. What a regular scalp massage does is wake up circulation and keep the scalp healthy — the best start for thicker, stronger hair. The two I’d reach for:',
    recs: [['rosemary', 'Rosemary — the scalp-care herb everyone’s talking about — in rich castor oil'], ['bhringraj', 'Called the “king of hair” in Ayurveda — a calming overnight oil']],
    after: 'For bald patches or a fast-receding hairline, please see a dermatologist.',
    chips: ['How do I apply it?', 'Which size should I take?', 'How is rosemary oil made?'],
  }),
  T({
    id: 'shine', mode: 'hair', label: 'soft, shiny hair',
    k: ['shine', 'shiny', 'dull', 'dullness', 'lifeless', 'silky', 'smooth', 'smoother', 'soft', 'softer', 'softness', 'lustre', 'luster', 'glossy', 'healthy hair', 'nourish', 'nourishment', 'nourishing', 'conditioning', 'conditioner'],
    text: 'For soft, shiny hair, a weekly warm-oil massage is the oldest trick there is. Try:',
    recs: [['hibiscus', 'Hibiscus & curry leaf — a grandmother’s recipe for softness and shine'], ['almond', 'Light and non-sticky — a few drops tame flyaways']],
    chips: ['How do I apply it?', 'Which size should I take?', 'How is hibiscus oil made?'],
  }),
  T({
    id: 'oily', mode: 'hair', label: 'an oily scalp',
    k: ['oily hair', 'oily', 'greasy', 'sticky', 'non sticky', 'nonsticky', 'light oil', 'lightweight', 'not heavy', 'heavy', 'sweat', 'sweaty'],
    text: 'Oily scalp? You can still oil — just keep it light, and wash it out after an hour instead of leaving it overnight.',
    recs: [['almond', 'Light and non-sticky — the easiest oil to wash out'], ['onion', 'In a light coconut base — great as a pre-wash treatment']],
    chips: ['How do I apply it?', 'Which size should I take?'],
  }),
  T({
    id: 'calm', mode: 'hair', label: 'relaxing',
    k: ['sleep', 'insomnia', 'stress', 'stressed', 'tension', 'headache', 'head ache', 'migraine', 'relax', 'relaxing', 'relaxation', 'calm', 'calming', 'cooling', 'body heat', 'anxiety', 'tired', 'peace', 'head massage'],
    text: 'A warm head massage before bed is one of the most relaxing things there is. The oil for that:',
    recs: [['bhringraj', 'Cooling and calming — massage into the scalp before sleep, wash off in the morning']],
    after: 'If headaches come often, do check with a doctor.',
    chips: ['How do I apply it?', 'Which size should I take?', 'How is bhringraj oil made?'],
  }),
  T({
    id: 'kidsHair', mode: 'hair', label: 'children’s hair',
    k: ['kid', 'kids', 'child', 'children', 'baby', 'babies', 'toddler', 'son', 'daughter', 'school', 'girl', 'boy', 'teen', 'teenager'],
    text: 'For children keep it simple: a mild oil and a gentle massage once a week.',
    recs: [['almond', 'Light and gentle — good for kids’ hair and skin'], ['amla', 'Coconut-based and mild, for a weekly champi']],
    after: 'Do a small patch test on the inner arm first if their skin is sensitive.',
    chips: ['How do I apply it?', 'Which size should I take?'],
  }),
  T({
    id: 'men', mode: 'hair', label: 'men',
    k: ['beard', 'moustache', 'mustache', 'men', 'mens', 'male', 'guys', 'gents', 'father', 'dad', 'brother', 'boyfriend'],
    text: 'For the beard, a few drops of almond oil keep it soft and the skin underneath less itchy. For a thinning crown, a weekly scalp massage:',
    recs: [['almond', 'For the beard — light and non-sticky'], ['rosemary', 'For the scalp — rosemary in castor oil, left on overnight']],
    chips: ['How do I apply it?', 'Which size should I take?'],
  }),

  // ── either range ──
  T({ id: 'pure', k: ['pure', 'purity', 'fake', 'fakes', 'adulterated', 'adulteration', 'mixed', 'mixing', 'blended', 'blending', 'genuine', 'original', 'real', 'authentic', 'quality', 'trust', 'how do i know', 'how can i trust', 'chemical', 'chemicals', 'preservative', 'preservatives', 'palm', 'palm oil', 'palmolein', 'hexane', 'solvent', 'solvents', 'organic', 'natural', 'duplicate', 'cheat', 'nakli', 'asli', 'milawat'], run: pure }),
  T({ id: 'wood', k: ['wood pressed', 'woodpressed', 'wooden', 'cold pressed', 'coldpressed', 'cold press', 'kachi ghani', 'kacchi ghani', 'ghani', 'chekku', 'kolhu', 'ganuga', 'marachekku', 'mara chekku', 'refined', 'unrefined', 'refined oil', 'difference', 'different', 'better than', 'why wood', 'expeller', 'vs refined'], run: wood }),
  T({ id: 'cloudy', k: ['cloudy', 'sediment', 'settled', 'settling', 'bottom', 'particles', 'hazy', 'haze', 'murky', 'layer', 'deposit', 'frozen', 'freeze', 'freezing', 'solid', 'solidified', 'white', 'thick', 'jammed', 'turned white'], w: 0.9, run: cloudy }),
  T({ id: 'shelf', k: ['storage', 'store it', 'how to store', 'how should i store', 'how do i store', 'storing', 'keep it', 'shelf life', 'expiry', 'expire', 'expires', 'expiration', 'how long does it last', 'last long', 'spoil', 'spoils', 'rancid', 'best before', 'fridge', 'refrigerate', 'sunlight'], run: shelf }),
  T({ id: 'size', k: ['size', 'sizes', 'how much', 'quantity', 'litre', 'liter', 'litres', 'liters', 'ml', 'tin', 'jar', 'bottle size', 'big bottle', 'small bottle', 'bigger', 'smaller', 'family of', 'people', 'members', 'persons', 'family', 'month', 'monthly', 'per month', 'a month', 'bulk', 'stock', 'how many', 'which pack', 'pack', 'how long will', 'last', 'enough', 'kg', 'kilo'], run: size }),
  T({ id: 'price', k: ['price', 'prices', 'pricing', 'cost', 'costs', 'rate', 'rates', 'how much is', 'how much does', 'kitna', 'kitne', 'kitne ka', 'kya rate', 'mrp', 'cheap', 'cheaper', 'cheapest', 'expensive', 'costly', 'affordable', 'budget', 'rupees', 'rs', 'inr', 'money', 'paisa', 'paise'], w: 1.2, run: price }),
  T({ id: 'offer', k: ['discount', 'discounts', 'offer', 'offers', 'deal', 'deals', 'coupon', 'code', 'sale', 'pamphlet', 'free'], w: 1.3, run: offer }),
  T({ id: 'delivery', k: ['deliver', 'delivery', 'delivered', 'home delivery', 'ship', 'shipping', 'courier', 'door', 'doorstep', 'cod', 'cash on delivery', 'online', 'pay', 'payment', 'upi', 'gpay', 'paytm', 'card', 'pincode', 'pin code', 'my area', 'send to', 'outside bangalore', 'other city', 'whitefield', 'koramangala', 'hsr', 'btm', 'jayanagar', 'hosur', 'sarjapur', 'bommanahalli', 'hebbal', 'indiranagar'], w: 1.1, run: delivery }),
  T({ id: 'store', k: ['store', 'shop', 'shops', 'outlet', 'address', 'where', 'where are you', 'located', 'location', 'directions', 'direction', 'route', 'map', 'maps', 'visit', 'come', 'walk in', 'timing', 'timings', 'open', 'opening', 'closing', 'hours', 'near', 'nearby', 'near me', 'electronic city', 'ananth nagar', 'temple', 'in person', 'physically'], run: store }),
  T({ id: 'process', w: 0.85, k: ['how is it made', 'how its made', 'how it is made', 'how is made', 'how made', 'how do you make', 'how you make', 'made', 'making', 'process', 'processing', 'journey', 'seed to bottle', 'show me how', 'video', 'manufacturing', 'manufacture', 'produce', 'production', 'prepared', 'prepare', 'extract', 'extracted', 'extraction', 'pressed', 'churn', 'churned', 'churning'], run: howMade }),
  T({ id: 'howto', k: ['how to apply', 'how do i apply', 'apply', 'applying', 'how to use', 'how do i use', 'use it', 'usage', 'how often', 'how many times', 'times a week', 'overnight', 'leave it', 'leave on', 'how long', 'champi', 'warm', 'warming', 'heat it', 'routine', 'ritual', 'method', 'steps', 'wash', 'washing', 'wash off', 'shampoo'], run: howto }),
  T({ id: 'allergy', k: ['allergy', 'allergic', 'allergies', 'sensitive', 'sensitive skin', 'patch test', 'reaction', 'rash', 'side effect', 'side effects', 'safe', 'safety', 'nut allergy', 'peanut allergy'], w: 1.2, run: allergy }),
  T({ id: 'addLastKw', k: ['add both', 'add them', 'add all', 'both of them', 'add the two', 'add these', 'take both'], w: 2.2, run: (c) => addItems(c, lastItems()) }),
  T({ id: 'order', w: 0.7, k: ['buy', 'buying', 'order', 'ordering', 'purchase', 'cart', 'basket', 'checkout', 'place order', 'book', 'add', 'add it', 'add this', 'add to order', 'add to cart', 'i want', 'want to buy', 'i need', 'take it', 'ill take', 'get it', 'send me', 'kharidna', 'lena', 'chahiye'], run: orderTopic }),
  T({ id: 'who', k: ['who are you', 'your name', 'what are you', 'are you a bot', 'bot', 'robot', 'ai', 'chatgpt', 'are you human', 'are you real', 'gubbi', 'what does gubbi mean', 'sparrow', 'sparrows', 'twin sparrows', 'about you', 'about the company', 'company', 'brand', 'owner', 'who makes'], run: who }),
  T({ id: 'human', k: ['human', 'real person', 'talk to someone', 'speak to someone', 'call', 'calling', 'phone', 'phone number', 'number', 'contact', 'customer care', 'support', 'helpline', 'whatsapp', 'whats app', 'message you', 'email', 'reach you', 'agent', 'manager'], run: human }),
  T({ id: 'hello', w: 0.7, k: ['hi', 'hii', 'hiii', 'hello', 'helo', 'hey', 'heyy', 'namaste', 'namaskar', 'namaskara', 'vanakkam', 'good morning', 'good evening', 'good afternoon', 'hola', 'yo', 'sup', 'whats up', 'hai'], run: hello }),
  T({ id: 'thanks', w: 0.6, k: ['thanks', 'thank you', 'thankyou', 'thank u', 'thx', 'ty', 'dhanyavad', 'dhanyavaad', 'shukriya', 'great', 'awesome', 'nice', 'cool', 'helpful', 'perfect', 'super', 'superb', 'good', 'ok thanks', 'wonderful', 'lovely'], run: thanks }),
  T({ id: 'bye', k: ['bye', 'goodbye', 'good bye', 'see you', 'see ya', 'tata', 'cya', 'good night'], run: bye }),
  T({ id: 'help', w: 0.4, k: ['help', 'confused', 'confusing', 'not sure', 'unsure', 'which oil', 'what oil', 'best oil', 'good oil', 'right oil', 'recommend', 'recommendation', 'suggest', 'suggestion', 'what should i buy', 'what to buy', 'which oil should', 'what oil should', 'should i buy', 'which to buy', 'other oils', 'more oils', 'show me oils', 'others', 'which one', 'choose', 'pick', 'best for me', 'for me', 'decide', 'advice', 'guide', 'options', 'what do you have', 'what do you sell', 'products', 'range', 'all oils', 'list', 'menu', 'catalogue', 'catalog', 'kaunsa', 'konsa'], run: help }),
  T({ id: 'modeCook', w: 0.5, k: ['for cooking', 'cooking', 'edible', 'kitchen', 'food', 'for food', 'eating', 'edible oil', 'edible oils'], run: (c) => setMode(c, 'edible') }),
  T({ id: 'modeHair', w: 0.5, k: ['for hair', 'hair', 'hair oil', 'hair oils', 'baal', 'for my hair'], run: (c) => setMode(c, 'hair') }),
  T({ id: 'yes', w: 0.65, k: ['yes', 'yeah', 'yep', 'yup', 'ya', 'sure', 'ok', 'okay', 'okk', 'haan', 'ha', 'han', 'please', 'go ahead', 'do it', 'why not', 'of course', 'definitely', 'alright', 'fine', 'theek hai', 'thik hai', 'done'], run: yes }),
  T({ id: 'no', w: 0.65, k: ['no', 'nope', 'nah', 'not now', 'later', 'nahi', 'nahin', 'na', 'no thanks', 'not really', 'dont', 'skip', 'maybe later'], run: no }),
];
const GENERIC = new Set(['help', 'hello', 'thanks', 'modeCook', 'modeHair', 'yes', 'no', 'who']);

// compile the keyword lists once
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const compile = (k) => new RegExp(`(?:^| )${esc(k).replace(/\\\*$/, '\\w*')}(?= |$)`);
for (const t of TOPICS) t.re = t.k.map((k) => [compile(k), 1 + 0.6 * (k.split(' ').length - 1)]);
const ALIAS_RE = Object.entries(ALIASES).map(([id, words]) => [id, words.map(compile)]);
const HAIR_RE = HAIR_CUES.map(compile), COOK_RE = COOK_CUES.map(compile);
const HAIR_ONLY_WORDS = /(?:^| )(onion|onions|pyaz|pyaaz|kanda|curry leaf|curry leaves|kadi patta|karivepaku)(?= |$)/;

// ── typo tolerance ─────────────────────────────────────────────
// Words Gubbi knows; a typed word one letter off (two for long words) is read as the known word.
const VOCAB = new Set();
for (const w of [...TOPICS.flatMap((t) => t.k), ...Object.values(ALIASES).flat(), ...HAIR_CUES, ...COOK_CUES]) for (const p of w.replace('*', '').split(' ')) if (p.length > 2) VOCAB.add(p);
const VOCAB_LIST = [...VOCAB];
// everyday words that sit one letter away from a keyword ("want"/"warm", "only"/"oily") — never "correct" these
const STOP = new Set('only with what whats when have more less some much many very also just like want need from this that them they then than your mine make made used uses does done will would should could about which there their other after before right long help take give tell know kind type home time week days every ever even here were where while these those into over under same such each most both mean means sure thing things well still cant wont isnt being been going gone find found look looking feel think really quite maybe thank today again little better using said says year years month months back away keep body hand hands high part case lots ones onto upon mind life live love likes liked wife else best good like same plus kindly want wanted wants tried trying start started first second third last lose lost while whole hole hold sold sell cool cook cost post most must mist past fast farm form from fine find wine mine nine none note nose rose rise rice nice once wise wish fish dish disk desk'.split(' '));
function osa(a, b, max) {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > max) return max + 1;
  let prev2 = null, prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v); if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[n];
}
function fixWord(w) {
  if (w.length < 4 || VOCAB.has(w) || STOP.has(w) || /\d/.test(w)) return w;
  const max = w.length >= 7 ? 2 : 1;
  let best = w, bd = max + 1;
  for (const v of VOCAB_LIST) {
    if (v[0] !== w[0] || Math.abs(v.length - w.length) > max || v.length < 4) continue;
    const d = osa(w, v, max);
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}
function normalize(s) {
  const words = s.toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  return words.map(fixWord).join(' ');
}

// ── "how many people?" ─────────────────────────────────────────
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, ek: 1, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhe: 6, saat: 7 };
const NUMW = `(\\d+|${Object.keys(NUM).join('|')})`;
const toNum = (x) => Math.max(1, Math.min(20, NUM[x] || parseInt(x, 10) || 0)) || null;
function parsePeople(raw, force) {
  const s = ` ${raw.toLowerCase()} `;
  let m;
  if (/\b(just me|only me|myself|alone|single|bachelor|me alone|one person|just for me|only for me|i live alone)\b/.test(s)) return 1;
  if (/\b(couple|two of us|me and my (wife|husband|partner)|husband and wife|wife and me|my wife and i|my husband and i)\b/.test(s)) return 2;
  if (/\b(joint family|big family|large family)\b/.test(s)) return 6;
  if (/\b(5|five) or more\b/.test(s)) return 6;
  if ((m = /(\d+)\s*(?:-|–|—|to|or)\s*(\d+)\s*(people|persons|members|of us|log)?/.exec(s)) && (force || m[3])) return toNum(m[2]);
  if ((m = new RegExp(`\\b(?:family of|we are|were|there are|total of|house of|home of)\\s+${NUMW}\\b`).exec(s))) return toNum(m[1]);
  if ((m = new RegExp(`\\b${NUMW}\\s*(?:\\+\\s*)?(?:people|persons|person|members|member|log|adults|ppl|of us|family members|jan|pax)\\b`).exec(s))) return toNum(m[1]);
  if (/\bsmall family\b/.test(s)) return 3;
  if (force && (m = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/.exec(s))) return toNum(m[1]);
  return null;
}

// ─────────────────────────────────────────────────────────────
//  The conversation
// ─────────────────────────────────────────────────────────────
let api = null;  // { wa, getMode, getViewing, orderIds }
let ctx = null;  // what this conversation is about (kept in sessionStorage by chat.js)
const fresh = () => ({ mode: null, last: [], people: null, pending: null, crossed: [], turn: 0 });

const R = (o) => ({ products: [], chips: [], links: [], ...o });
const cardFor = (P, why) => ({ id: P.id, why: why || P.tagline, size: suggestSize(P, ctx.people) });
const focus = (c) => c.prods[0] || (ctx.last[0] && byId(ctx.last[0])) || api.getViewing?.() || null;
const lastItems = () => ctx.last.map((id) => byId(id)).filter(Boolean).map((P) => ({ id: P.id, size: suggestSize(P, ctx.people) }));
const waLink = (msg) => api.wa(msg);
const mapLink = { label: 'Get directions', href: BRAND.maps, kind: 'map' };
const callLink = { label: `Call ${BRAND.phone}`, href: `tel:${BRAND.phone.replace(/\s/g, '')}`, kind: 'tel' };
export const suggestions = (mode) => (mode === 'hair'
  ? ['Something for hair fall', 'What helps with dandruff?', 'Grey hair — what works?', 'How do I apply hair oil?']
  : ['Which oil helps with weight loss?', 'Best oil for deep frying?', 'Which size for a family of 4?', 'Where is your store?']);
const oilChips = (mode) => [...PRODUCTS[mode || 'edible'].slice(0, 4).map((P) => ({ label: short(P), act: { type: 'product', id: P.id } })), { label: 'Help me choose', act: { type: 'quizStart', mode: mode || 'edible' } }];

/** Topic with recommended oils → reply (the mentioned oil, if it is one of them, goes first). */
function recReply(t, c) {
  let recs = t.recs.map(([id, why]) => ({ P: byId(id), why }));
  let lead = '';
  const m = c.prods.find((P) => modeOf(P) === t.mode);
  if (m) {
    const i = recs.findIndex((r) => r.P === m);
    if (i >= 0) { recs.unshift(...recs.splice(i, 1)); lead = `Good choice — **${m.name}** works well here.\n\n`; }
    else lead = `**${m.name}** is lovely for ${lowerFirst(listOf(m.uses.slice(0, 2)))}, but for ${t.label} I’d lean another way.\n\n`;
  }
  recs = recs.slice(0, 2);
  ctx.mode = t.mode || ctx.mode;
  ctx.last = recs.map((r) => r.P.id);
  ctx.pending = { type: 'offer', items: [{ id: recs[0].P.id, size: suggestSize(recs[0].P, ctx.people) }] };
  return R({ text: lead + t.text, products: recs.map((r) => cardFor(r.P, r.why)), after: t.after, chips: t.chips || [] });
}

function productInfo(P, c) {
  ctx.mode = modeOf(P); ctx.last = [P.id];
  ctx.pending = { type: 'offer', items: [{ id: P.id, size: suggestSize(P, ctx.people) }] };
  if (P.id === 'coconut' && c.hairCue) {
    ctx.last = ['coconut', 'amla']; ctx.mode = 'hair';
    ctx.pending = { type: 'offer', items: [{ id: 'coconut', size: '500 ml' }] };
    return R({
      text: 'Our pure **Coconut Oil** works beautifully on hair too — same oil, churned from sun-dried copra in our wooden ghani. For a herbal boost, **Amla Hair Oil** is amla slow-cooked into that same cold-pressed coconut oil.',
      products: [{ id: 'coconut', why: 'For cooking — and a lovely plain hair oil', size: '500 ml' }, cardFor(byId('amla'), 'Amla slow-cooked in coconut oil, for weekly champi')],
      chips: ['How do I apply hair oil?', 'Which size should I take?'],
    });
  }
  const alt = (modeOf(P) === 'edible' ? EDIBLE : HAIR).find((Q) => Q !== P && Q.uses.some((u) => P.uses.includes(u))) || (modeOf(P) === 'edible' ? EDIBLE : HAIR).find((Q) => Q !== P);
  return R({
    text: `**${P.name}** · ${P.local}\n${P.desc}\n\nBest for ${lowerFirst(listOf(P.uses.map(lowerFirst)))}.`,
    products: [cardFor(P)],
    after: P.benefits.slice(0, 2).map((b) => `• ${b}`).join('\n'),
    chips: ['Which size should I take?', `How is ${short(P).toLowerCase()} oil made?`, alt ? `${short(P)} vs ${short(alt).toLowerCase()}?` : 'Where is your store?'],
  });
}

function compare(A, B) {
  ctx.mode = modeOf(A); ctx.last = [A.id, B.id];
  const line = (P) => `• **${P.name}** — ${lowerFirst(P.tagline)} Best for ${lowerFirst(listOf(P.uses.slice(0, 3).map(lowerFirst)))}.`;
  const both = modeOf(A) === 'edible' && modeOf(B) === 'edible';
  return R({
    text: `Both are made the slow way — the difference is what you’ll use them for:\n\n${line(A)}\n${line(B)}`,
    products: [cardFor(A), cardFor(B)],
    after: both ? 'Can’t decide? Plenty of homes keep both — one for frying, one for tadka — and rotating two oils is better for you anyway.' : '',
    chips: [{ label: 'Add both to my order', act: { type: 'addLast' } }, 'Which size should I take?', `How is ${short(A).toLowerCase()} oil made?`],
  });
}

function sizeAnswer(P, n) {
  const mode = modeOf(P), s = suggestSize(P, n);
  const who = n === 1 ? 'just you' : `${n} people`;
  const per = mode === 'edible' ? 'about ½ litre per person a month' : 'a couple of champis a week each';
  const i = P.sizes.indexOf(s);
  let text = `For ${who}, I’d take the **${s}** of ${P.name} — at ${per}, it lasts ${lastsFor(s, n, mode)}.`;
  let after = '';
  if (mode === 'edible' && litres(s) >= 5) {
    if (i > 0) text += ` (Want to try it first? The ${P.sizes[i - 1]} is there too.)`;
    after = 'Bigger packs mean fewer trips to the shop — kept sealed and out of the sun, wood-pressed oil stays good for months.';
  }
  ctx.last = [P.id, ...ctx.last.filter((id) => id !== P.id)].slice(0, 2);
  ctx.pending = { type: 'offer', items: [{ id: P.id, size: s }] };
  const other = ctx.last[1] && byId(ctx.last[1]);
  return R({
    text, after,
    products: [{ id: P.id, why: `Suggested for ${who}`, size: s }],
    chips: [
      { label: `Add the ${s} to my order`, act: { type: 'add', items: [{ id: P.id, size: s }] } },
      other ? { label: `And for ${short(other)}?`, act: { type: 'sizeFor', id: other.id } } : 'Where is your store?',
      'Do you deliver?',
    ],
  });
}

function crossSell(addedIds) {
  const PAIR = {
    groundnut: ['mustard', 'for tadka and pickles'], sunflower: ['mustard', 'for tadka and pickles'], mustard: ['groundnut', 'for frying and everyday cooking'],
    sesame: ['coconut', 'for Kerala dishes and baking'], coconut: ['sesame', 'for podi, chutneys and kuzhambu'],
    amla: ['almond', 'for the lengths and ends'], onion: ['almond', 'for the lengths and ends'], bhringraj: ['almond', 'for the lengths and ends'],
    rosemary: ['almond', 'for the lengths and ends'], almond: ['amla', 'for the scalp'], hibiscus: ['amla', 'for the scalp'],
  };
  const inOrder = new Set(api.orderIds?.() || []);
  for (const id of addedIds) {
    const pair = PAIR[id];
    if (!pair || inOrder.has(pair[0]) || addedIds.includes(pair[0]) || ctx.crossed.includes(pair[0])) continue;
    const Q = byId(pair[0]);
    const size = modeOf(Q) === 'edible' ? '500 ml' : '100 ml';
    ctx.crossed.push(Q.id);
    ctx.pending = { type: 'offer', items: [{ id: Q.id, size }] };
    const text = modeOf(Q) === 'edible'
      ? `\n\nOne thought: most kitchens keep a second oil ${pair[1]}, and rotating two is better for you too. Shall I add a ${size} **${Q.name}** to go with it?`
      : `\n\nOne thought: scalp oils work best with something light ${pair[1]}. Shall I add a ${size} **${Q.name}** too?`;
    return { text, chips: [{ label: `Yes, add ${short(Q)}`, act: { type: 'add', items: [{ id: Q.id, size }] } }, { label: 'Send my order', act: { type: 'openOrder' } }, { label: 'No thanks', act: { type: 'no' } }] };
  }
  return null;
}
function afterAdd(items, count) {
  const names = listOf(items.map((it) => `**${byId(it.id).name} · ${it.size}**`));
  const x = crossSell(items.map((it) => it.id));
  if (x) return R({ text: `Done — ${names} ${items.length > 1 ? 'are' : 'is'} in your order.${x.text}`, chips: x.chips });
  ctx.pending = null;
  return R({
    text: `Done — ${names} ${items.length > 1 ? 'are' : 'is'} in your order (${count} item${count > 1 ? 's' : ''} so far). Send it on WhatsApp whenever you’re ready — the team confirms the price and delivery with you. No payment is taken here.`,
    chips: [{ label: 'Send my order', act: { type: 'openOrder' } }, { label: 'Add another oil', act: { type: 'browse' } }, { label: 'Keep browsing', act: { type: 'close' } }],
  });
}
function addItems(c, items) {
  if (!items.length) return R({ text: 'Happy to! Which oil should I add?', chips: oilChips(c.mode) });
  const count = (api.orderCount?.() || 0) + items.length;
  const r = afterAdd(items, count);
  r.do = { type: 'add', items };
  return r;
}

// ── topic handlers ──
function pure(c) {
  ctx.pending = null;
  return R({
    text: 'Fair question — plenty of bottles say “cold-pressed”. Our answer: **come and watch**. We churn our own oil in a wooden ghani at our store in Electronic City, every single day — no solvents, no bleach, no blending, no preservatives. See the seeds go in, taste the oil, then decide.',
    after: 'Bring our pamphlet along when you visit — it gets you a special discount.',
    links: [mapLink],
    chips: [{ label: 'Show me how it’s made', act: { type: 'journey', id: (focus(c) || EDIBLE[0]).id } }, 'What does wood-pressed mean?', 'Which oil should I buy?'],
  });
}
function wood(c) {
  if (c.mode === 'hair' || ctx.mode === 'hair' && !c.cookCue) {
    return R({
      text: 'Our hair oils start from **cold-pressed base oils** (coconut, sesame or castor). Then real herbs are slow-cooked into them for hours on a low flame — the classical Ayurvedic *taila paka* way. Most store-bought hair oils are mineral oil with a dash of perfume and extract.',
      chips: [{ label: 'Compare the two', act: { type: 'scroll', to: '#compare' } }, 'Something for hair fall', 'How do I apply hair oil?'],
    });
  }
  return R({
    text: `${FAQ.edible[0][1]}\n\nRefined oil is usually heated above 200 °C, often extracted with solvents, then bleached and deodorised — that’s why it looks so clear and tastes of nothing.`,
    chips: [{ label: 'Compare it with refined', act: { type: 'scroll', to: '#compare' } }, { label: 'Show me how it’s made', act: { type: 'journey', id: (focus(c) || EDIBLE[0]).id } }, 'Which oil should I buy?'],
  });
}
function cloudy(c) {
  if (c.prods.some((P) => P.id === 'coconut') || /\b(solid|frozen|freeze|freezing|white|jammed|thick)\b/.test(c.t)) {
    return R({ text: 'Coconut oil turns **white and solid below about 24 °C** — that’s a sign it’s pure, not that anything is wrong. Stand the bottle in warm water for a few minutes and it melts right back.', chips: ['How should I store it?', 'Which oil should I buy?'] });
  }
  return R({ text: FAQ.edible[1][1], chips: ['How should I store it?', 'What does wood-pressed mean?'] });
}
function shelf(c) {
  const hair = (c.mode || ctx.mode) === 'hair';
  return R({
    text: hair ? 'Keep the bottle tightly closed, away from sunlight and steam (not on the bathroom shelf above the shower). Use within about a year of opening.' : FAQ.edible[3][1],
    after: hair ? '' : 'That’s why I suggest a pack size you’ll finish in a few months — fresher oil, better taste.',
    chips: ['Which size should I take?', 'Which oil should I buy?'],
  });
}
function size(c) {
  if (c.people) ctx.people = c.people;
  const P = focus(c);
  if (!P) {
    ctx.pending = { type: 'pickOil', then: 'size' };
    return R({ text: 'Happy to work out the size! Which oil is it for?', chips: oilChips(c.mode || ctx.mode) });
  }
  if (!ctx.people) {
    ctx.pending = { type: 'people', id: P.id };
    const q = modeOf(P) === 'hair' ? 'How many people will be using it?' : 'How many people do you cook for?';
    return R({
      text: `Let’s get the size right for **${P.name}**. ${q}`,
      chips: [1, 2, 4, 6].map((n, i) => ({ label: ['Just me', '2 people', '3–4 people', '5 or more'][i], act: { type: 'people', n } })),
    });
  }
  return sizeAnswer(P, ctx.people);
}
function price(c) {
  const P = focus(c);
  ctx.pending = P ? { type: 'offer', items: [{ id: P.id, size: suggestSize(P, ctx.people) }] } : null;
  return R({
    text: `Prices depend on the oil and the pack size, and the team confirms them with you on WhatsApp — nothing is charged on this site.${P ? ` You can ask about **${P.name}** in one tap below.` : ''}\n\nWood-pressed oil costs a little more than refined because a wooden ghani turns slowly and makes small batches — you’re paying for oil that was never heated, bleached or blended.`,
    after: 'Want to save a little? **Bring our pamphlet to the store** for a special discount.',
    products: P ? [cardFor(P)] : [],
    links: [{ label: P ? `Ask the price of ${short(P)} oil` : 'Ask the prices on WhatsApp', href: waLink(`Hi ${BRAND.full}! What is the price of ${P ? `${P.name} (${suggestSize(P, ctx.people)})` : 'your oils'}?`), kind: 'wa' }],
    chips: P ? ['Which size should I take?', 'Where is your store?'] : ['Which oil should I buy?', 'Where is your store?'],
  });
}
function offer() {
  return R({
    text: 'Here’s the one to know: **bring our pamphlet to the store** and you get a special discount. For orders on WhatsApp, just ask the team if anything is running this week.',
    links: [mapLink],
    chips: ['Where is your store?', 'Which oil should I buy?'],
  });
}
function delivery() {
  const n = (api.orderIds?.() || []).length;
  return R({
    text: `${FAQ.edible[5][1]}\n\nEasiest way: tap **Add to order** on the oils you want, then send the whole list on WhatsApp in one message with your area. The team confirms the price and delivery with you — nothing is paid on the site.`,
    links: [{ label: 'Ask about delivery', href: waLink(`Hi ${BRAND.full}! Do you deliver to my area? My pincode is: `), kind: 'wa' }],
    chips: n ? [{ label: 'Send my order', act: { type: 'openOrder' } }, 'Which oil should I buy?'] : ['Which oil should I buy?', 'Which size for a family of 4?'],
  });
}
function store() {
  return R({
    text: `We’re at **${BRAND.address.join(', ')}**. Come watch the ghani turn, taste the oil and take a bottle home.\n\nFor today’s timings, send us a quick message.`,
    after: '**Bring our pamphlet** — it gets you a special discount at the store.',
    links: [mapLink, callLink, { label: 'Ask the timings', href: waLink(`Hi ${BRAND.full}! I'd like to visit your store. What are your timings today?`), kind: 'wa' }],
    chips: [{ label: 'Show me how it’s made', act: { type: 'journey', id: EDIBLE[0].id } }, 'Which oil should I buy?'],
  });
}
function howMade(c) {
  const P = focus(c) || PRODUCTS[c.mode || ctx.mode || api.getMode()][0];
  ctx.last = [P.id, ...ctx.last.filter((id) => id !== P.id)].slice(0, 2);
  return R({ text: `Here’s the whole journey of **${P.name}** — from one seed in the earth to the sealed bottle, in 3D. Scroll through it at your own pace; I’ll be right here in the corner.`, do: { type: 'journey', id: P.id } });
}
function howto(c) {
  const mode = c.mode || ctx.mode || (focus(c) && modeOf(focus(c))) || api.getMode();
  if (mode === 'hair') {
    const s = RITUALS.hair.items;
    return R({
      text: `The champi, step by step:\n\n${s.map((it, i) => `${i + 1}. **${it.title}** — ${it.text}`).join('\n')}`,
      after: FAQ.hair[0][1],
      chips: ['Which oil suits my hair?', 'Which size should I take?'],
    });
  }
  const P = focus(c);
  if (P && P.id === 'mustard') return R({ text: 'For pickles and that classic mustard flavour: heat the oil till it just begins to smoke, let it cool, then use. For tadka, a spoonful straight in the hot pan is all you need.', chips: ['Which size should I take?', 'How is mustard oil made?'] });
  const s = RITUALS.edible.items;
  return R({
    text: `Use it just like any cooking oil — it simply tastes better:\n\n${s.map((it) => `• **${it.title}** — ${it.text} (${it.tip})`).join('\n')}`,
    chips: ['Which oil should I buy?', 'Which size should I take?'],
  });
}
function allergy(c) {
  const mode = c.mode || ctx.mode || api.getMode();
  return R({
    text: mode === 'hair'
      ? `${FAQ.hair[3][1]} Onion and rosemary oils have a stronger scent — if you’re sensitive to smells, almond or amla are the gentlest.`
      : 'If you’re allergic to peanuts, **skip groundnut oil** — cold-pressed oil keeps the nut’s natural proteins. Sunflower or coconut are the usual safe choices, but check with your doctor if you have a known seed or nut allergy (sesame is a common one too).',
    chips: mode === 'hair' ? ['Which oil suits my hair?'] : ['Tell me about sunflower oil', 'Which oil should I buy?'],
  });
}
function orderTopic(c) {
  const ps = c.prods;
  // "add mustard oil to my order" → straight in, at the suggested size
  if (ps.length && /\badd\b/.test(c.t)) return addItems(c, ps.slice(0, 2).map((P) => ({ id: P.id, size: suggestSize(P, ctx.people) })));
  if (ps.length) {
    ctx.mode = modeOf(ps[0]); ctx.last = ps.slice(0, 2).map((P) => P.id);
    ctx.pending = { type: 'offer', items: ps.slice(0, 2).map((P) => ({ id: P.id, size: suggestSize(P, ctx.people) })) };
    const s = suggestSize(ps[0], ctx.people);
    return R({
      text: `Lovely — **${listOf(ps.slice(0, 2).map((P) => P.name))}** it is. Pick a size on the card and tap **Add to order**; when you’re done, the whole list goes to us on WhatsApp in one message.`,
      products: ps.slice(0, 2).map((P) => cardFor(P)),
      chips: [ps.length > 1 ? { label: 'Add both to my order', act: { type: 'addLast' } } : { label: `Add the ${s}`, act: { type: 'add', items: [{ id: ps[0].id, size: s }] } }, 'Which size should I take?'],
    });
  }
  if (ctx.pending?.type === 'offer' && /\b(add|yes|take|want)\b/.test(c.t)) return addItems(c, ctx.pending.items);
  const P = focus(c);
  if (P) {
    const s = suggestSize(P, ctx.people);
    ctx.pending = { type: 'offer', items: [{ id: P.id, size: s }] };
    return R({ text: `Shall I add **${P.name} · ${s}** to your order?`, products: [cardFor(P)], chips: [{ label: 'Yes, add it', act: { type: 'add', items: [{ id: P.id, size: s }] } }, 'Which size should I take?', 'Show me other oils'] });
  }
  return R({ text: 'Happy to help! Which oil would you like?', chips: oilChips(c.mode || ctx.mode) });
}
function who() {
  return R({
    text: `I’m **Gubbi** — that’s Kannada for *sparrow* — the little helper of ${BRAND.full}. I know every oil we churn, how it’s made and what it’s good for. For anything I can’t answer, the team is one WhatsApp message away.`,
    links: [{ label: 'WhatsApp the team', href: waLink(`Hi ${BRAND.full}! I have a question.`), kind: 'wa' }],
    chips: suggestions(ctx.mode || api.getMode()).slice(0, 3),
  });
}
function human() {
  return R({
    text: `Of course — call us on **${BRAND.phone}**, or send a WhatsApp message and the team will reply personally.`,
    links: [callLink, { label: 'WhatsApp us', href: waLink(`Hi ${BRAND.full}! I have a question about your oils.`), kind: 'wa' }],
  });
}
function hello() {
  return R({ text: 'Namaste! What can I help you find today? Tell me what you cook, or what your hair needs.', chips: suggestions(ctx.mode || api.getMode()) });
}
function thanks() {
  const n = (api.orderIds?.() || []).length;
  ctx.pending = null;
  if (n) return R({ text: `Happy to help! Your order has ${n} item${n > 1 ? 's' : ''} — send it on WhatsApp whenever you’re ready.`, chips: [{ label: 'Send my order', act: { type: 'openOrder' } }, { label: 'Keep browsing', act: { type: 'close' } }] });
  return R({ text: 'Happy to help! If you like, I can put an oil in your order for you — just tell me which one.', chips: ['Which oil should I buy?', 'Where is your store?'] });
}
function bye() {
  ctx.pending = null;
  return R({ text: 'Bye for now! Come and watch the ghani turn sometime — and bring the pamphlet for a discount.', do: { type: 'close', delay: 1600 } });
}
function help(c) {
  if (/\b(what do you (have|sell|make)|products|range|all oils|other oils|more oils|others|list|menu|catalog|catalogue)\b/.test(c.t)) {
    return R({
      text: `We make five wood-pressed **edible oils** — ${listOf(EDIBLE.map((P) => short(P)))} — and six slow-infused **hair oils**: ${listOf(HAIR.map((P) => short(P)))}.\n\nTell me what you need and I’ll point you to the right one.`,
      chips: [{ label: 'Help me choose', act: { type: 'quizStart' } }, ...suggestions(c.mode || ctx.mode || api.getMode()).slice(0, 2)],
    });
  }
  const mode = c.mode || ctx.mode;
  if (!mode) {
    ctx.pending = { type: 'mode', then: 'quiz' };
    return R({ text: 'Happy to help you choose! Is it for **cooking**, or for your **hair**?', chips: [{ label: 'For cooking', act: { type: 'mode', mode: 'edible' } }, { label: 'For my hair', act: { type: 'mode', mode: 'hair' } }] });
  }
  return startQuiz(mode);
}
function setMode(c, mode) {
  ctx.mode = mode;
  const then = ctx.pending?.type === 'mode' ? ctx.pending.then : null;
  if (then === 'quiz' || c.t.split(' ').length <= 3) return startQuiz(mode);
  return R({ text: mode === 'hair' ? 'Hair it is! What’s bothering it most?' : 'Cooking it is! What do you cook most?', chips: suggestions(mode) });
}
function yes(c) {
  const p = ctx.pending;
  if (p?.type === 'offer') return addItems(c, p.items);
  if (p?.type === 'mode') return R({ text: 'Is it for **cooking**, or for your **hair**?', chips: [{ label: 'For cooking', act: { type: 'mode', mode: 'edible' } }, { label: 'For my hair', act: { type: 'mode', mode: 'hair' } }] });
  return R({ text: 'Great! What would you like to know?', chips: suggestions(ctx.mode || api.getMode()) });
}
function no() {
  const had = ctx.pending;
  ctx.pending = null;
  const n = (api.orderIds?.() || []).length;
  if (had?.type === 'offer' && n) return R({ text: 'No problem! Your order is ready whenever you are.', chips: [{ label: 'Send my order', act: { type: 'openOrder' } }, { label: 'Keep browsing', act: { type: 'close' } }] });
  return R({ text: 'No problem. Anything else I can help with?', chips: suggestions(ctx.mode || api.getMode()) });
}

// ── the 3-question finder, as a chat ──
function startQuiz(mode) {
  ctx.mode = mode;
  ctx.pending = { type: 'quiz', mode, step: 0, scores: {}, picks: [] };
  return R({ text: `Let’s find it in three quick questions.\n\n**${FINDER[mode].questions[0].q}**`, chips: quizChips(mode, 0) });
}
const quizChips = (mode, step) => FINDER[mode].questions[step].options.map(([label], i) => ({ label, act: { type: 'quiz', i } }));
function quizAnswer(i) {
  const q = ctx.pending, F = FINDER[q.mode], Q = F.questions[q.step];
  const [label, points] = Q.options[i];
  q.picks.push(label);
  for (const [id, v] of Object.entries(points)) q.scores[id] = (q.scores[id] || 0) + v;
  q.step++;
  if (q.step < F.questions.length) {
    const ack = ['Got it.', 'Nice.', 'Okay!'][q.step % 3];
    return R({ text: `${ack} **${F.questions[q.step].q}**`, chips: quizChips(q.mode, q.step) });
  }
  const ranked = [...PRODUCTS[q.mode]].sort((a, b) => (q.scores[b.id] || 0) - (q.scores[a.id] || 0));
  const [P, alt] = ranked;
  ctx.last = [P.id, alt.id]; ctx.pending = { type: 'offer', items: [{ id: P.id, size: suggestSize(P, ctx.people) }] };
  return R({
    text: `Your match is **${P.name}** — ${lowerFirst(P.tagline)}${alt && (q.scores[alt.id] || 0) > 0 ? `\n\nA close second: **${alt.name}**.` : ''}`,
    products: [{ id: P.id, why: q.picks.join(' · '), size: suggestSize(P, ctx.people) }],
    chips: [`Which size should I take?`, { label: `Show me how it’s made`, act: { type: 'journey', id: P.id } }, `Tell me about ${short(alt).toLowerCase()} oil`],
  });
}
function matchOption(t, options) {
  let best = -1, bs = 0;
  const ord = { first: 0, '1': 0, second: 1, '2': 1, third: 2, '3': 2, fourth: 3, '4': 3, last: options.length - 1 };
  const words = t.split(' ');
  if (words.length <= 2) for (const w of words) if (w in ord) return ord[w];
  options.forEach(([label], i) => {
    const lw = normalize(label).split(' ').filter((w) => w.length > 2);
    const hit = lw.filter((w) => words.includes(w)).length / (lw.length || 1);
    if (hit > bs) { bs = hit; best = i; }
  });
  return bs >= 0.5 ? best : -1;
}

// ── understanding a message ──
function understand(raw) {
  const t = normalize(raw);
  const hairCue = HAIR_RE.some((r) => r.test(t)), cookCue = COOK_RE.some((r) => r.test(t));
  let prods = ALIAS_RE.filter(([, res]) => res.some((r) => r.test(t))).map(([id]) => byId(id));
  if (cookCue && !hairCue) prods = prods.filter((P) => modeOf(P) === 'edible' || !HAIR_ONLY_WORDS.test(t));
  // the order the oils were mentioned in
  prods.sort((a, b) => firstIndex(t, a) - firstIndex(t, b));
  const mode = hairCue && !cookCue ? 'hair' : cookCue && !hairCue ? 'edible' : null;
  return { raw, t, hairCue, cookCue, prods, mode };
}
function firstIndex(t, P) {
  let best = 1e9;
  for (const w of ALIASES[P.id]) { const i = ` ${t} `.indexOf(` ${w} `); if (i >= 0 && i < best) best = i; }
  return best;
}
function scoreTopics(c) {
  const hint = c.mode || (c.prods[0] && modeOf(c.prods[0])) || ctx.mode || null;
  let best = null, bs = 0;
  for (const t of TOPICS) {
    if (t.need && !c.prods.some((P) => P.id === t.need)) continue;
    let s = 0;
    for (const [re, w] of t.re) if (re.test(c.t)) s += w;
    if (!s) continue;
    s *= t.w || 1;
    if (t.mode && hint) s *= t.mode === hint ? 1.35 : 0.55;
    if (s > bs) { bs = s; best = t; }
  }
  return bs >= 0.5 ? { topic: best, score: bs } : null;
}

function handleAct(act, c) {
  switch (act.type) {
    case 'add': return addItems(c, act.items);
    case 'addLast': return addItems(c, lastItems());
    case 'added': return afterAdd([{ id: act.id, size: act.size }], api.orderCount?.() || 1);
    case 'quiz': return ctx.pending?.type === 'quiz' ? quizAnswer(act.i) : startQuiz(ctx.mode || api.getMode());
    case 'quizStart': return startQuiz(act.mode || ctx.mode || api.getMode());
    case 'mode': ctx.mode = act.mode; return startQuiz(act.mode);
    case 'people': {
      ctx.people = act.n;
      const P = (ctx.pending?.id && byId(ctx.pending.id)) || focus(c);
      return P ? sizeAnswer(P, act.n) : R({ text: `Got it — ${act.n === 1 ? 'just you' : `${act.n} people`}. Which oil is it for?`, chips: oilChips(ctx.mode) });
    }
    case 'sizeFor': { const P = byId(act.id); return ctx.people ? sizeAnswer(P, ctx.people) : size({ ...c, prods: [P] }); }
    case 'product': {
      const P = byId(act.id);
      if (ctx.pending?.type === 'pickOil') { ctx.last = [P.id]; return size({ ...c, prods: [P] }); }
      return productInfo(P, c);
    }
    case 'journey': { const P = byId(act.id); ctx.last = [P.id, ...ctx.last.filter((id) => id !== P.id)].slice(0, 2); return R({ text: `Opening the journey of **${P.name}**, seed to bottle…`, do: { type: 'journey', id: P.id } }); }
    case 'scroll': return R({ text: 'Here you go — drag the line to compare.', do: { type: 'scroll', to: act.to } });
    case 'openOrder': {
      const n = (api.orderIds?.() || []).length;
      if (!n) return R({ text: 'Your order is empty so far — tell me which oil and I’ll add it.', chips: oilChips(ctx.mode) });
      ctx.pending = null;
      return R({ text: 'Here’s your order. Tap **Send order on WhatsApp** — your name and area go in the message, and the team confirms price and delivery.', do: { type: 'openOrder' } });
    }
    case 'browse': return R({ text: 'Sure — which one?', chips: oilChips(ctx.mode || api.getMode()) });
    case 'close': return R({ text: 'Okay! I’ll be right here in the corner if you need me.', do: { type: 'close', delay: 900 } });
    case 'no': return no();
    default: return fallback(c);
  }
}

function fallback(c) {
  if (c.prods.length >= 2) return compare(c.prods[0], c.prods[1]);
  if (c.prods.length) return productInfo(c.prods[0], c);
  const mode = c.mode || ctx.mode || api.getMode();
  return R({
    text: 'Hmm, I’m not sure I understood that one. I’m best at finding the right oil, the right size, and getting you to our store — try one of these, or ask the team directly:',
    links: [{ label: 'Ask this on WhatsApp', href: waLink(`Hi ${BRAND.full}! ${c.raw}`), kind: 'wa' }],
    chips: suggestions(mode),
  });
}

function reply(raw, { act } = {}) {
  ctx.turn++;
  const c = understand(raw || '');
  if (act) return handleAct(act, c);
  const p = ctx.pending;
  const hit = scoreTopics(c);
  const people = parsePeople(c.raw, p?.type === 'people');
  if (people && p?.type !== 'people') ctx.people = people; // "family of 5, which oil for frying?" → sized for 5

  // answers to a question Gubbi just asked
  if (p?.type === 'quiz') {
    const i = matchOption(c.t, FINDER[p.mode].questions[p.step].options);
    if (i >= 0) return quizAnswer(i);
    if (!hit || hit.score < 1.2) return R({ text: `Pick the closest one — or tell me in your own words. **${FINDER[p.mode].questions[p.step].q}**`, chips: quizChips(p.mode, p.step) });
    ctx.pending = null;
  }
  if (p?.type === 'people' && people) { ctx.people = people; return sizeAnswer(byId(p.id), people); }
  if (p?.type === 'pickOil' && c.prods.length) { ctx.last = [c.prods[0].id]; return size(c); }
  if (p?.type === 'mode' && (c.mode || /\b(cook|cooking|food|kitchen|edible|hair)\b/.test(c.t))) {
    return setMode(c, c.mode || (/\bhair\b/.test(c.t) ? 'hair' : 'edible'));
  }
  if (people && (!hit || hit.topic.id === 'size' || GENERIC.has(hit.topic.id))) { ctx.people = people; return size(c); }

  if (hit) {
    const t = hit.topic;
    // "is mustard good?", "hi, tell me about sesame" — the oil matters more than the small talk
    if (c.prods.length && GENERIC.has(t.id) && t.id !== 'who') return c.prods.length >= 2 ? compare(c.prods[0], c.prods[1]) : productInfo(c.prods[0], c);
    if (c.prods.length >= 2 && /\b(vs|versus|or|better|difference|compare|between)\b/.test(c.t) && !['order', 'addLastKw', 'size', 'price'].includes(t.id)) return compare(c.prods[0], c.prods[1]);
    if (t.recs) return recReply(t, { ...c, mode: c.mode || t.mode });
    return t.run({ ...c, mode: c.mode || t.mode }, t);
  }
  return fallback(c);
}

// ─────────────────────────────────────────────────────────────
export function createGubbi(options) {
  api = options;
  ctx = fresh();
  return {
    reply,
    greet() {
      const P = api.getViewing?.();
      const mode = api.getMode();
      const chips = suggestions(mode);
      if (P) chips.unshift(`Tell me about ${short(P).toLowerCase()} oil`);
      return R({
        text: 'Namaste! I’m **Gubbi**, the sparrow from Twin Sparrows. Tell me what you cook, or what your hair needs, and I’ll find you the right oil.\n\nType your question — or tap the mic and just say it.',
        chips: chips.slice(0, 4),
      });
    },
    /** A teaser in the corner was tapped: start from what it said. */
    nudge(kind, P) {
      if (kind === 'size' && P) {
        ctx.last = [P.id, ...ctx.last.filter((id) => id !== P.id)].slice(0, 2); ctx.mode = modeOf(P);
        return size({ prods: [P], t: '', raw: '', mode: modeOf(P) });
      }
      if (kind === 'hair') { ctx.mode = 'hair'; return R({ text: 'Looking after your hair? Tell me what’s bothering it most — I’ll find the oil for it.', chips: suggestions('hair') }); }
      return this.greet();
    },
    get ctx() { return ctx; },
    restore(saved) { if (saved && typeof saved === 'object') ctx = { ...fresh(), ...saved }; },
    reset() { ctx = fresh(); },
  };
}
