import type { Highlight } from "@/db/schema";

/**
 * Demo catalogue. Everything here is placeholder stock so the shop can be seen
 * working on day one. One click in the admin removes all of it.
 */
const px = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`;

export const DEMO_CATEGORIES = [
  { slug: "outerwear", name: "Outerwear", tagline: "For weather, and for walking into rooms.", image: "/images/coat-walk.jpg" },
  { slug: "knitwear", name: "Knitwear", tagline: "Warmth you can push the sleeves up on.", image: px(8436983) },
  { slug: "dresses", name: "Dresses", tagline: "One decision and you're dressed.", image: px(40242163) },
  { slug: "kurtas", name: "Kurtas", tagline: "Cut long, worn easily.", image: px(9246697) },
  { slug: "tailoring", name: "Tailoring", tagline: "Sharp shoulders, soft insides.", image: px(8483685) },
  { slug: "shirts", name: "Shirts", tagline: "Better on the third wear.", image: "/images/campaign-man.jpg" },
  { slug: "basics", name: "Basics", tagline: "The layer everything else depends on.", image: px(8498700) },
  { slug: "trousers", name: "Trousers", tagline: "Wide, high and comfortable sitting down.", image: px(28168172) },
  { slug: "denim", name: "Denim", tagline: "Give it a year.", image: px(17466240) },
  { slug: "accessories", name: "Accessories", tagline: "The part people ask about.", image: px(8502484) },
];

export const CATEGORY_HIGHLIGHTS: Record<string, Highlight[]> = {
  outerwear: [
    { title: "Room for a knit", body: "Cut with a dropped shoulder and a deep armhole, so a jumper goes underneath without a fight." },
    { title: "Keeps its line", body: "Bonded facings hold the collar and front edge flat after a full season of being thrown over chairs." },
    { title: "Useful pockets", body: "Set at wrist height and lined, deep enough for a phone, keys and a cold hand." },
  ],
  knitwear: [
    { title: "Soft from the first wear", body: "Brushed before it's cut, so there's no scratchy week to get through." },
    { title: "Shape that comes back", body: "Ribbed cuffs and hem with a little stretch, so pushed-up sleeves stay up and come back down." },
    { title: "Easy to look after", body: "Cool wash, dry flat. No special trips to the cleaner." },
  ],
  dresses: [
    { title: "Moves with you", body: "Enough fabric in the skirt to sit on the floor, take stairs and catch a breeze." },
    { title: "Pockets", body: "Yes. Both sides, in the seam, big enough for a phone." },
    { title: "Flat shoes or heels", body: "The hem is set to clear the ankle, so it works with whatever you walked out in." },
  ],
  kurtas: [
    { title: "Cool in real heat", body: "An open weave that lets air through and dries quickly after a wash." },
    { title: "Side slits that sit right", body: "Cut to start at the hip, so you can walk fast and sit cross-legged." },
    { title: "Detail you can feel", body: "Stitching at the neckline and cuffs, finished flat on the inside so nothing itches." },
  ],
  tailoring: [
    { title: "A soft shoulder", body: "Structure from the cut instead of heavy pads, so it feels closer to a cardigan than a uniform." },
    { title: "Works in pieces", body: "The jacket stands up on its own with denim. The trousers do the same with a tee." },
    { title: "Lined where it matters", body: "Lined through the sleeves so it slides on over a shirt or a knit." },
  ],
  shirts: [
    { title: "Gets better", body: "Washed once before it reaches you, so the first wear already feels like the tenth." },
    { title: "Length that stays put", body: "Long enough to stay tucked in, even enough at the hem to leave out." },
    { title: "Buttons that last", body: "Sewn on with a wrapped shank, with a spare inside the side seam." },
  ],
  basics: [
    { title: "Heavy enough to hold", body: "A dense knit that isn't see-through and doesn't cling." },
    { title: "Neck that keeps its shape", body: "Double-stitched rib that lies flat after the wash." },
    { title: "Cut to layer", body: "Room through the body, neat at the shoulder, so it works alone or under a coat." },
  ],
  trousers: [
    { title: "High and comfortable", body: "Sits at the waist with a little give at the back, so it's fine through dinner." },
    { title: "Falls straight", body: "Enough weight in the cloth to hang cleanly and skim your shoes." },
    { title: "Real pockets", body: "Deep side pockets that don't gape when you sit down." },
  ],
  denim: [
    { title: "Breaks in, not down", body: "A mid-weight denim that softens at the elbows and knees and keeps its colour." },
    { title: "Hardware that holds", body: "Solid buttons and riveted stress points." },
    { title: "Boxy on purpose", body: "Cut wide in the body so it goes over a hoodie." },
  ],
  accessories: [
    { title: "Made for every day", body: "Finished edges and reinforced corners at the places that usually go first." },
    { title: "Light to carry", body: "Big enough for the day without weighing you down before you've filled it." },
    { title: "Goes with most of it", body: "Picked to sit next to everything else in the shop." },
  ],
};

const CARE: Record<string, string> = {
  outerwear: "Brush after wear and air overnight. Dry clean once or twice a season.",
  knitwear: "Cool hand wash, press out the water in a towel, dry flat.",
  dresses: "Machine wash cool on gentle. Hang to dry and iron while slightly damp.",
  kurtas: "Machine wash cold with like colours. Line dry in shade.",
  tailoring: "Steam to refresh. Dry clean when it needs it.",
  shirts: "Machine wash at 30°. Hang dry. Iron warm if you like it crisp.",
  basics: "Machine wash at 30° inside out. Tumble dry low.",
  trousers: "Machine wash cool inside out. Hang by the waistband.",
  denim: "Wash cold, inside out, as rarely as you can stand.",
  accessories: "Wipe with a soft dry cloth. Keep out of heavy rain.",
};

export type DemoProduct = {
  t: string;
  w: string;
  h: string;
  c: string;
  d: "women" | "men" | "all";
  p: number;
  was?: number;
  img: string[];
  colors: [string, string][];
  sizes: "alpha" | "waist" | "one";
  m: string;
  fit?: "small" | "large";
  tags: string[];
  body: string;
  feat?: boolean;
  hl?: Highlight[];
};

const P = (
  t: string, w: string, h: string, c: string, d: DemoProduct["d"], p: number, was: number | undefined,
  img: (number | string)[], colors: [string, string][], m: string, body: string, tags: string,
  extra: Partial<Pick<DemoProduct, "sizes" | "fit" | "feat" | "hl">> = {},
): DemoProduct => ({
  t, w, h, c, d, p, was, img: img.map((i) => (typeof i === "number" ? px(i) : i)), colors, m, body,
  tags: tags.split(","), sizes: c === "accessories" ? "one" : c === "trousers" && d === "men" ? "waist" : "alpha", ...extra,
});

const INK: [string, string] = ["Ink", "#1f1c1d"];
const BONE: [string, string] = ["Bone", "#e9dfcc"];
const LAC: [string, string] = ["Lac", "#561528"];

export const DEMO_PRODUCTS: DemoProduct[] = [
  P("The Lac Coat", "Lac Coat", "A long, dense wool coat in our deepest red. Big enough to hide in, sharp enough to be seen in.", "outerwear", "women", 189, 240,
    ["/images/coat-front.jpg", "/images/coat-walk.jpg", "/images/coat-detail.jpg", "/images/coat-back.jpg", "/images/campaign-hero.jpg"],
    [LAC, INK], "70% wool, 30% recycled polyester. Fully lined.",
    "The coat the rest of the shop is built around. It's cut long and loose with a dropped shoulder, a wide peak lapel and a half belt that pulls the back in just enough. The colour comes from lac, the resin that has dyed cloth across South Asia for centuries, and it shifts from wine to brown as the light goes.",
    "coat,wool,winter,red,longline", {
      feat: true,
      hl: [
        { title: "Heavy where it counts", body: "Dense brushed wool blocks the wind at the shoulders and back, then hangs loose through the body so you can sit, drive and carry a bag in it." },
        { title: "Cut for what's under it", body: "A dropped shoulder and a deep armhole leave room for a thick knit. Take your usual size. It's meant to be roomy." },
        { title: "Pockets for cold hands", body: "Two patch pockets set at wrist height, deep enough for a phone, keys and a hand all at once." },
      ],
    }),
  P("Cobalt Roll-Neck", "Cobalt", "A blue that does the work of an entire outfit.", "knitwear", "men", 84, undefined, [8527552, 8527551], [["Cobalt", "#4c6fc4"], INK], "100% merino wool",
    "A mid-weight merino roll-neck with a tall collar that folds once and stays there. Wear it on its own with dark trousers, or let the collar show above a coat.", "roll neck,turtleneck,merino,blue,winter", { feat: true }),
  P("Indigo Pleat Dress", "Indigo", "Forty pleats and a skirt that keeps moving after you've stopped.", "dresses", "women", 128, 160, [40242163], [["Indigo", "#46609f"], LAC], "Viscose crepe with a cotton lining",
    "Long sleeves, a close bodice and a full pleated skirt that falls to the ankle. It packs into a corner of a bag and hangs out in a steamy bathroom.", "maxi,pleated,blue,occasion,long sleeve", { feat: true }),
  P("Courtyard Trench", "Trench", "Rain on the outside, dry on the inside, good from every angle.", "outerwear", "women", 142, undefined, [7760026, 7760027], [["Sand", "#b89f7c"], INK], "Cotton gabardine, water-repellent finish",
    "A full-length trench with a storm flap, a proper belt and a back that's worth turning around for. Sized to go over everything.", "coat,rain,beige,belted", { feat: true }),
  P("Khadi Band-Collar Shirt", "Khadi", "Hand-loom texture and nothing extra.", "shirts", "men", 58, undefined, [22441297], [["Khadi", "#e8ddcd"], ["Sky", "#a9c0d6"]], "100% handwoven cotton-linen",
    "A pullover shirt with a short placket and a band collar. The cloth is slubby and cool, with small irregularities that come from the loom. No two are quite the same.", "linen,summer,kurta shirt,cream,collarless", { feat: true }),
  P("Arch Kurta Set", "Arch", "Slate cotton, slim trousers, one quiet dupatta.", "kurtas", "women", 96, 118, [9246697], [["Slate", "#5b6468"]], "100% cotton, block printed",
    "A three-piece set with a straight kurta, narrow trousers and a light dupatta. The print is small enough to read as a solid from across the room.", "kurta set,cotton,grey,festive,suit", { feat: true }),
  P("Rani Suit", "Rani", "For the days you'd rather not blend in.", "tailoring", "women", 176, 220, [14016818], [["Rani pink", "#c8237e"], INK], "Wool blend with stretch",
    "A boxy single-button jacket and pleated trousers in a pink that has been dressing weddings for generations. Sold as a set so the dye always matches.", "pink,suit,blazer,wedding,occasion", { feat: true }),
  P("Sky Tote", "Sky Tote", "Holds the laptop, the lunch and the spare jumper.", "accessories", "all", 74, 92, [36364968, 36385199], [["Sky", "#a5b6cf"]], "Grained vegan leather, cotton lining",
    "A structured tote that stands up by itself. Zip top, back pocket for a phone and handles long enough for a coat sleeve.", "tote,bag,blue,work,laptop", { feat: true }),

  P("Ash Storm Coat", "Storm", "A grey-green trench with somewhere to be.", "outerwear", "women", 134, undefined, [7890210, 7890193], [["Ash", "#8b897c"]], "Cotton twill", "An oversized storm coat with raglan sleeves and wide epaulettes. Wear it open and let it follow you.", "trench,coat,grey,oversized", { fit: "large" }),
  P("Half-Day Trench", "Half Day", "The short one. Finishes above the knee.", "outerwear", "women", 118, 148, [26100314, 26100318], [["Stone", "#d6d0c6"]], "Cotton blend, light water-repellent finish", "A cropped double-breasted trench with a nipped waist and dark horn-look buttons. Good over a dress when a full coat is too much.", "trench,short coat,cream,belted", { fit: "small" }),
  P("Fern Field Coat", "Fern", "Olive cotton with a tie waist and four working pockets.", "outerwear", "women", 126, undefined, [8343178], [["Fern", "#5e6447"]], "Waxed cotton", "Made for long grass and short notice. The waist ties from the inside, so you can wear it straight or shaped.", "field jacket,green,olive,belted"),
  P("Amber Wrap Coat", "Amber", "Wraps like a robe, holds like a coat.", "outerwear", "women", 158, 198, [14436103], [["Amber", "#a9754f"]], "Wool blend", "A knee-length wrap coat with a wide belt and storm shoulders. No buttons to lose.", "camel,wrap,coat,wool"),
  P("Snowline Parka", "Parka", "Fleece-lined and unbothered by February.", "outerwear", "men", 146, undefined, [6478261], [["Oat", "#d9cfbb"]], "Cotton canvas, fleece lining", "A hooded parka with a soft lining that runs all the way into the pockets. Zip and button front, adjustable at the waist.", "parka,hood,winter,cream,men"),
  P("Charcoal Chore Jacket", "Chore", "Three pockets and no opinions.", "outerwear", "men", 112, undefined, [13917294], [["Charcoal", "#53565b"], INK], "Brushed wool-cotton", "A workwear shape in a softer cloth. Smart enough to replace a blazer, easy enough to replace a cardigan.", "work jacket,overshirt,grey,men"),
  P("Night Rider Jacket", "Rider", "Black leather, clean front, collar that snaps shut.", "outerwear", "men", 198, 245, [29343279], [INK], "Lamb leather, viscose lining", "A minimal biker with one zip and no extra hardware. It will crease where you bend and look better for it.", "leather,biker,black,men", { fit: "small" }),
  P("Clay Overshirt", "Clay", "Somewhere between a shirt and a jacket.", "outerwear", "men", 88, undefined, [5140792], [["Clay", "#a67f69"]], "Washed linen-cotton", "Wear it buttoned as a shirt or open over a tee. The colour was picked from an unglazed cup.", "overshirt,brown,linen,men"),

  P("Mauve Funnel Knit", "Mauve", "Oversized, funnel-necked and hard to give back.", "knitwear", "women", 92, 115, [7760234, 7760233], [["Mauve", "#b48f8c"], BONE], "Alpaca blend", "A chunky knit with a collar tall enough to hide a bad morning. The yarn is brushed, so it's light for its size.", "jumper,sweater,pink,turtleneck,oversized", { fit: "large", feat: true }),
  P("Oat Roll-Neck", "Oat", "Folded cuffs, folded collar, zero scratch.", "knitwear", "women", 86, undefined, [6996083, 6995898], [["Oat", "#c9b397"], INK], "Extra-fine merino and cashmere", "A relaxed roll-neck with deep ribbed cuffs. Fine enough to tuck in, warm enough to go without a coat in October.", "turtleneck,beige,merino,cashmere"),
  P("Honey Rib Knit", "Honey", "Close-fitting rib in a colour that likes daylight.", "knitwear", "women", 64, undefined, [5789010], [["Honey", "#c19a5b"]], "Cotton-cashmere rib", "A fitted rib with a round neck and long sleeves. It holds its shape, so it works under a blazer as well as it does with jeans.", "jumper,yellow,rib,fitted", { fit: "small" }),
  P("Slate Slouch Knit", "Slouch", "Falls off one shoulder on purpose.", "knitwear", "women", 78, 96, [8436983], [["Slate", "#6b7787"]], "Mohair blend", "A deep V, wide sleeves and a cropped body. Wear it with something high-waisted and leave it at that.", "jumper,blue,grey,cropped,v neck", { fit: "large" }),
  P("Ivory Fisherman", "Fisher", "A proper thick jumper.", "knitwear", "all", 98, undefined, [4471280], [["Ivory", "#efe7d8"]], "100% lambswool", "Heavy ribbed lambswool with a raglan sleeve. The kind that sits on the back of a chair all winter.", "jumper,cream,chunky,wool"),
  P("Madder Roll-Neck", "Madder", "The red one everybody borrows.", "knitwear", "men", 82, undefined, [6626023], [["Madder", "#b3202f"], INK], "Fine merino", "A light roll-neck in a clear red. It fits close, so go up a size for a looser look.", "turtleneck,red,merino,men", { fit: "small" }),
  P("Peacock Cardigan", "Peacock", "Cables, deep green and four buttons.", "knitwear", "men", 104, 130, [2731361], [["Peacock", "#1f5a57"]], "Wool-cotton cable knit", "A cabled cardigan that layers over a roll-neck without bulk. Made to be worn like a jacket indoors.", "cardigan,green,cable,men"),

  P("Leaf Wrap Dress", "Leaf", "Wraps, ties, done.", "dresses", "women", 108, undefined, [22222932], [["Leaf", "#6faa55"]], "Soft-washed linen", "A long wrap dress with a deep overlap that stays closed on a windy day. Long sleeves with a buttoned cuff.", "wrap,green,linen,maxi"),
  P("Haldi Pinafore", "Haldi", "Turmeric yellow over a white shirt, as nature intended.", "dresses", "women", 89, 110, [19291722], [["Haldi", "#b9852c"]], "Cotton satin", "A full-length pinafore with a square neck. Layer it over a shirt in winter and wear it alone in summer.", "pinafore,yellow,mustard,modest,layering"),
  P("Madder Smock", "Smock", "A dress with room for a second helping.", "dresses", "women", 94, undefined, [38208861], [["Madder", "#7d1d26"]], "Cotton poplin", "Volume through the body, gathered sleeves and a hem at mid-calf. It looks like a statement and feels like a nightshirt.", "smock,red,oversized,midi", { fit: "large" }),
  P("Batik Column Dress", "Batik", "Hand-drawn wax print, long and lean.", "dresses", "women", 116, undefined, [3754187], [["Rust batik", "#7f4337"]], "Cotton batik", "A straight column in a print made with wax and patience. Because the pattern is placed by hand, yours will be slightly different from the photo.", "batik,print,modest,long,red"),
  P("Night Column Gown", "Night", "Black, to the floor, high at the neck.", "dresses", "women", 148, 185, [27049266], [INK], "Stretch crepe", "A sleeveless gown with a high neck and a clean fall. It's lined, it doesn't crease and it sits well through dinner.", "gown,black,evening,occasion,maxi", { fit: "small" }),
  P("Garden Tea Dress", "Garden", "Print, puff sleeves and trainers if you like.", "dresses", "women", 76, undefined, [13282702], [["Garden print", "#4a4442"]], "Printed viscose", "A button-through tea dress with a soft puff sleeve. The dark ground makes it easy to wear past summer.", "print,floral,midi,summer"),
  P("Dusk Maxi", "Dusk", "Long, soft and good in a breeze.", "dresses", "women", 112, undefined, [34373987], [["Dusk", "#94767c"]], "Pleated chiffon, fully lined", "A modest maxi with a gathered waist, full sleeves and enough skirt to make an exit in.", "modest,maxi,purple,pink,long sleeve"),

  P("Haldi Threadwork Kurta", "Thread", "Yellow cotton with a red thread at the neck.", "kurtas", "women", 62, 78, [8771006], [["Haldi", "#dcb441"]], "100% cotton, embroidered yoke", "A straight kurta with a hand-guided embroidered yoke and three-quarter sleeves. Bright enough for a daytime function.", "kurta,yellow,embroidered,festive"),
  P("Jaal Floral Kurta", "Jaal", "Teal flowers on white, light as a curtain.", "kurtas", "women", 54, undefined, [35504999], [["Teal jaal", "#56b2ad"]], "Cotton voile", "A block-printed kurta in a breathable voile. It comes with a cotton slip, so there's nothing to match underneath.", "kurta,floral,white,green,summer"),
  P("Sindoor Kurta", "Sindoor", "Clear red, small buttons, a good mood.", "kurtas", "women", 58, undefined, [4584566], [["Sindoor", "#d3202c"]], "Cotton silk", "A short kurta with a line of covered buttons and a band collar. Wear it with trousers for work or with a skirt for dinner.", "kurta,red,short,silk"),
  P("Gulabi Printed Kurta", "Gulabi", "Pink with white vines, made for hot pavements.", "kurtas", "women", 56, 70, [35445207], [["Gulabi", "#b8325c"]], "100% cotton", "A V-neck kurta in a vine print that hides creases well. Side pockets, side slits, no fuss.", "kurta,pink,print,summer"),

  P("Mint Boxy Blazer", "Mint", "The colour is loud and the cut is quiet.", "tailoring", "women", 138, undefined, [8483685, 8483838], [["Mint", "#8dc79a"], BONE], "Recycled twill", "An oversized blazer with a straight back and a low button. The matching trousers are sold as part of the set.", "blazer,green,oversized,suit", { fit: "large" }),
  P("Chalk Flare Suit", "Chalk", "White, head to toe, on purpose.", "tailoring", "women", 168, undefined, [31215272], [["Chalk", "#f2f0ec"]], "Crepe with stretch", "A longline jacket and flared trousers. Lined all the way through, so white stays white.", "suit,white,flare,modest,wedding"),
  P("Espresso Blazer", "Espresso", "Borrowed from him and never returned.", "tailoring", "women", 124, 155, [19601324], [["Espresso", "#3a2a24"]], "Wool blend", "A big, soft-shouldered blazer that works with a tie, a tee or nothing much at all.", "blazer,brown,oversized,wool", { fit: "large" }),
  P("Rose Long Blazer", "Rose", "Past the hip, with patch pockets.", "tailoring", "women", 132, undefined, [7691068], [["Rose", "#e3a5b5"], BONE], "Linen blend", "A summer blazer cut long and unlined. It creases, and that's half the point.", "blazer,pink,linen,summer"),

  P("White Linen Henley", "Linen", "Sun, salt and three buttons.", "shirts", "men", 52, undefined, [9637778], [["White", "#f6f5f1"], ["Sky", "#a9c0d6"]], "100% linen", "A half-button linen shirt with a rolled sleeve tab. Ships pre-washed so it's soft from the start.", "linen,white,summer,henley"),
  P("Peacock Overshirt", "Peacock", "Deep teal corduroy with two chest pockets.", "shirts", "men", 72, 90, [8053518], [["Peacock", "#1e5c72"]], "Fine corduroy", "A thick shirt that thinks it's a jacket. Wear it buttoned up with the collar out or open over a white tee.", "corduroy,blue,teal,shirt jacket"),
  P("Ink Camp Shirt", "Camp", "Short sleeves, open collar, straight hem.", "shirts", "men", 46, undefined, [11576960], [INK, ["White", "#f6f5f1"]], "Tencel and cotton", "A camp-collar shirt with enough drape to stay off your back in the heat.", "short sleeve,black,summer,camp collar"),
  P("Chalk Short-Sleeve Shirt", "Chalk", "Crisp cotton with room across the shoulders.", "shirts", "men", 44, undefined, [19456413], [["Chalk", "#f4f3ef"]], "Cotton poplin", "A short-sleeve button-down cut for bigger frames, with extra length through the body.", "white,short sleeve,plus,big and tall", { fit: "large" }),
  P("Fern Drape Shirt", "Drape", "Half tucked is how it wants to be worn.", "shirts", "women", 58, 72, [18532851], [["Fern", "#6e7458"], BONE], "Washed satin", "A loose shirt with a dropped shoulder and a long back hem. It moves like silk and washes like cotton.", "satin,green,oversized,blouse", { fit: "large" }),

  P("Heavy Everyday Tee", "Tee", "The white tee that isn't see-through.", "basics", "women", 28, undefined, [9558752, 9558777], [["White", "#fafaf8"], INK], "240 gsm organic cotton", "Dense, boxy and slightly cropped. It took a lot of samples to get the neck right.", "t-shirt,white,cotton,essential", { feat: true }),
  P("Boxy Ink Tee", "Boxy", "Wide sleeves, high neck, very black.", "basics", "women", 28, undefined, [9558766, 9558583], [INK, ["White", "#fafaf8"]], "240 gsm organic cotton", "The same dense cotton as our everyday tee, cut wider with an elbow-length sleeve.", "t-shirt,black,oversized", { fit: "large" }),
  P("Studio Tee", "Studio", "Neat at the shoulder, easy at the waist.", "basics", "men", 26, undefined, [17858295, 17858292], [["White", "#fafaf8"], INK], "200 gsm combed cotton", "A regular-fit tee with a small rib collar. Buy two, because the first one won't make it to the wardrobe.", "t-shirt,white,men,essential"),
  P("Long Weekend Tee", "Weekend", "A longer cut that covers when you reach.", "basics", "men", 28, undefined, [8498700], [["Chalk", "#eef0ea"]], "220 gsm cotton", "A relaxed tee with a dropped shoulder and a straight hem.", "t-shirt,white,oversized,men", { fit: "large" }),
  P("Cloud Hoodie", "Cloud", "Heavyweight, brushed inside, no logo.", "basics", "men", 68, 84, [8217400, 8217415], [["Cloud", "#f1f2f3"], INK], "400 gsm brushed cotton", "A clean hoodie with a double-layer hood that stands up by itself. No drawstring ends to chew.", "hoodie,white,sweatshirt"),
  P("Sand Hoodie", "Hoodie", "For the walk there and the sofa after.", "basics", "all", 66, undefined, [7479808, 6311670], [["Sand", "#dccbb5"], INK], "380 gsm loopback cotton", "An oversized hoodie with a kangaroo pocket and long ribbed cuffs. Shared by whoever gets to it first.", "hoodie,beige,cream,oversized,unisex", { fit: "large" }),
  P("Ink Sweat Set", "Ink Set", "Hoodie and joggers that match without trying.", "basics", "men", 96, undefined, [6311629], [INK], "350 gsm cotton fleece", "A matching set in a deep black that holds its colour. Buy it for the flight and wear it all week.", "hoodie,black,tracksuit,set"),

  P("Wide-Leg Trouser", "Wide", "High waist, long line, serious swish.", "trousers", "women", 72, undefined, [28168172], [INK, BONE], "Heavy crepe", "Full-length trousers with a flat front and a hidden zip. Long enough for heels, and easy to hem if you don't wear them.", "wide leg,black,high waist", { feat: true }),
  P("Camel Wide Trouser", "Camel", "The other half of every good jumper.", "trousers", "women", 74, 92, [31400266, 31400265], [["Camel", "#b9885f"]], "Wool blend with stretch", "A softly pleated trouser with a wide leg and a clean waistband.", "wide leg,brown,beige,pleated"),
  P("Contrast-Stitch Trouser", "Stitch", "Black cotton outlined in white thread.", "trousers", "women", 64, undefined, [32995268], [INK], "Cotton drill", "Straight-leg trousers with visible seams that draw the shape for you.", "black,straight,cotton,cargo"),
  P("Garden Palazzo", "Palazzo", "Flowers from hip to floor.", "trousers", "women", 58, undefined, [39457509], [["Garden print", "#c98f86"]], "Printed viscose", "Elasticated at the back, wide at the hem and very difficult to be cross in.", "floral,print,wide leg,summer,palazzo", { fit: "large" }),

  P("Washed Denim Set", "Denim", "Jacket and wide cargo in the same soft wash.", "denim", "women", 134, 168, [17466240], [["Light wash", "#8ba0c9"]], "100% cotton denim", "A cropped jacket and full-leg cargos cut from one roll, so the wash matches exactly.", "denim,blue,set,wide leg,jacket", { feat: true }),
  P("Azure Denim Jacket", "Azure", "Bright, boxy and broken in already.", "denim", "women", 86, undefined, [8714168], [["Azure", "#2f7fb8"]], "100% cotton denim", "A classic trucker shape with a slightly wider sleeve. The colour comes from a second dip in the dye.", "denim,jacket,blue"),
  P("Yard Denim Jacket", "Yard", "The big one. Wear it falling off.", "denim", "women", 92, undefined, [15903062], [["Mid wash", "#4f6f9f"]], "100% cotton denim", "An oversized jacket with dropped shoulders. It goes over a hoodie and still closes.", "denim,jacket,oversized,blue", { fit: "large" }),

  P("Tangerine Satchel", "Satchel", "One buckle and a very good orange.", "accessories", "women", 118, 148, [8502484], [["Tangerine", "#c0662c"]], "Vegetable-tanned leather", "A structured satchel with an oversized buckle and a detachable strap. The leather will darken as you use it.", "bag,leather,orange,crossbody"),
  P("Blush Top-Handle Bag", "Blush", "Small, stiff and surprisingly roomy.", "accessories", "women", 68, undefined, [21897145, 21897141], [["Blush", "#e9b7a8"], ["Sage", "#8fb09a"]], "Vegan leather", "A little top-handle bag that fits a phone, a wallet, keys and a lipstick. Comes with a long strap.", "bag,pink,mini,crossbody"),
  P("Two-Way Tote", "Two Way", "Taupe one side, sky the other.", "accessories", "all", 82, undefined, [36367484], [["Taupe", "#7d6e5a"], ["Sky", "#a5b6cf"]], "Grained vegan leather", "A soft tote with a zipped centre pocket. Folds flat when it's empty.", "bag,tote,brown,work"),
  P("Marigold Silk Square", "Marigold", "Neck, wrist, hair or bag handle.", "accessories", "women", 36, undefined, [36455711], [["Marigold", "#e3a62e"]], "100% silk twill", "A small printed square with a hand-rolled edge. It arrives folded in a box, ready to give away.", "scarf,silk,yellow,gift"),
  P("Leaf Drape Scarf", "Leaf", "Long enough to be a hood.", "accessories", "women", 42, 52, [28635628], [["Leaf", "#8aa53a"]], "Silk-viscose", "A wide, light scarf with a soft sheen. Wear it as a shawl, a hood or a very good reason to stand near a window.", "scarf,green,modest,shawl"),
];

export const careFor = (category: string) => CARE[category] ?? "Follow the label inside.";

/** Placeholder reviews. Every one is stored and shown with a "Sample" label. */
export const SAMPLE_REVIEWS: { name: string; rating: number; title: string; body: string; size: string; fit: string }[] = [
  { name: "Meher A.", rating: 5, title: "Heavier than I expected, in a good way", body: "The weight is what sold me once it arrived. It hangs properly and doesn't flap about. I'm 168 cm and the M hits just below my calf.", size: "M", fit: "true" },
  { name: "Tom R.", rating: 5, title: "Colour is spot on", body: "It looks the same as the photos in daylight, a bit darker at night. Seams are tidy inside as well.", size: "L", fit: "true" },
  { name: "Ifrah S.", rating: 4, title: "Great, slightly long in the sleeve", body: "Beautiful piece. The sleeves are a touch long on me so I fold them once. Would still buy again.", size: "S", fit: "large" },
  { name: "Dana K.", rating: 5, title: "Worn it nine days running", body: "I bought it for one event and it hasn't gone back in the wardrobe since. It washes well too.", size: "M", fit: "true" },
  { name: "Arjun P.", rating: 4, title: "Go up if you're between sizes", body: "It's neat across the shoulders. I swapped the M for an L and the exchange was simple.", size: "L", fit: "small" },
  { name: "Lucía M.", rating: 5, title: "Feels more expensive than it was", body: "The finish on the inside is what got me. No loose threads and the lining is smooth.", size: "S", fit: "true" },
  { name: "Hiba N.", rating: 5, title: "Mum has asked for one", body: "Bought it for myself, lent it once, and now I'm ordering a second one.", size: "XL", fit: "true" },
  { name: "Greta L.", rating: 3, title: "Nice, but it creases", body: "I like the shape a lot. It does need a steam after a day of sitting, so keep that in mind.", size: "M", fit: "true" },
];
