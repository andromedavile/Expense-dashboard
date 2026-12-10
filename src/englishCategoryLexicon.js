// 100% Free Client-Side English Semantic Spending Lexicon & Morphological Classifier
// Matches phrases, English dictionary tokens, and compound merchant/word stems offline.

const PHRASE_RULES = [
  // Food delivery & cafes/grocers (must precede generic single-word transport/retail matches)
  { cat: "Food", score: 12, phrases: ["uber eats", "ubereats", "skip the dishes", "skipthedishes", "door dash", "doordash", "grub hub", "grubhub", "tim hortons", "second cup", "aroma espresso", "krispy kreme", "bubble tea", "ice cream", "frozen yogurt", "dairy queen", "no frills", "food basics", "farm boy", "real canadian", "h mart", "whole foods", "trader joe", "sam's club", "wal-mart", "burger king", "five guys", "shake shack", "in-n-out", "chick-fil-a", "taco bell", "jersey mike", "firehouse sub", "jimmy john", "little caesars", "pizza pizza", "pizza hut", "dim sum", "food court", "coffee shop", "tea house", "tea room", "bake shop", "sweet shop", "pub grub", "hot dog", "fried chicken"] },
  // Housing & utilities
  { cat: "Housing", score: 12, phrases: ["wyse meter", "wyse meter solutions", "paymentus service fee", "property tax", "property management", "property mgmt", "condo fee", "maintenance fee", "water bill", "hydro bill", "toronto hydro", "bc hydro", "hydro one", "union gas", "enbridge gas", "alectra utilities", "home insurance", "tenant insurance", "renters insurance", "public storage", "self storage", "virgin plus", "freedom mobile", "public mobile", "air conditioning", "pest control", "lawn care", "snow removal"] },
  // Transport & travel
  { cat: "Transport", score: 12, phrases: ["go transit", "oc transpo", "up express", "via rail", "air canada", "porter airlines", "flair airlines", "united airlines", "american airlines", "british airways", "petro canada", "petro-canada", "canadian tire gas", "gas station", "service station", "ev charging", "green p", "parking meter", "parking meters", "407 etr", "car wash", "auto repair", "auto parts", "jiffy lube", "tire center", "car rental", "rent a car", "beck taxi", "ride share"] },
  // Entertainment & media
  { cat: "Entertainment", score: 12, phrases: ["apple music", "apple tv", "disney plus", "prime video", "youtube premium", "epic games", "riot games", "landmark cinema", "escape room", "live nation", "box office", "movie theater", "movie theatre", "comedy club", "mini golf", "theme park", "water park", "art gallery", "concert hall", "rock climbing"] },
  // Shopping & retail
  { cat: "Shopping", score: 12, phrases: ["best buy", "apple store", "foot locker", "holt renfrew", "hudson's bay", "the bay", "shoppers drug", "london drugs", "dollar tree", "five below", "canadian tire", "home depot", "home hardware", "ace hardware", "barnes & noble", "pet valu", "tj maxx", "tk maxx", "old navy", "banana republic", "mac cosmetics", "department store", "convenience store", "thrift store", "dollar store", "hardware store", "shoe store", "pet store", "gift shop", "flower shop", "sporting goods"] },
];

// Extensive English words & merchant terms organized by category (exact word tokens)
const CATEGORY_WORD_LISTS = {
  Food: `
    food foods eat eats eatery dining dine dinner lunch breakfast brunch supper meal meals snack snacks
    feast treat treats cuisine culinary gastronomy kitchen cook cooking chef catering caterer banquet
    restaurant restaurants diner diners bistro bistros brasserie trattoria osteria izakaya cantina taqueria
    rotisserie steakhouse smokehouse grill grille bbq barbecue pizzeria cafeteria canteen buffet
    pub pubs tavern taverns taproom brewery breweries microbrewery winery wineries vineyard cidery distillery
    bar lounge cocktail cocktails mocktail mocktails spirits liquor wine beer ale lager stout cider sake
    coffee coffees cafe cafes espresso latte cappuccino americano macchiato mocha cortado flatwhite
    roaster roasters roastery tea teas matcha chai boba pearl smoothie smoothies juice juices juicery
    soda cola lemonade beverage beverages drink drinks refreshment refreshments sparkling
    bakery bakeries bakehouse patisserie boulangerie bagel bagels bread loaf loaves sourdough baguette
    croissant croissants muffin muffins scone scones pastry pastries donut donuts doughnut doughnuts
    cake cakes cupcake cupcakes pie pies tart tarts cookie cookies brownie brownies biscuit biscuits
    chocolate chocolates chocolatier candy candies fudge caramel toffee sweet sweets dessert desserts
    gelato sorbet custard pudding mousse tiramisu cannoli crepe crepes waffle waffles pancake pancakes
    grocery groceries grocer grocers supermarket supermarkets minimart bodega deli delicatessen butcher
    butchery meatshop fishmonger seafood seafoods produce farmer farmers market organic pantry harvest
    fruit fruits apple apples banana bananas orange oranges berry berries strawberry blueberry raspberry
    grape grapes mango mangoes melon watermelon peach peaches pear pears plum plums cherry cherries
    lemon lemons lime limes avocado avocados coconut pineapple kiwi fig dates raisin
    vegetable vegetables veggie veggies tomato tomatoes potato potatoes onion onions garlic ginger carrot
    carrots lettuce spinach kale cabbage broccoli cauliflower pepper peppers cucumber zucchini eggplant
    mushroom mushrooms corn peas beans lentil lentils chickpea chickpeas tofu tempeh edamame
    meat meats beef steak steaks burger burgers hamburger cheeseburger patty ribeye sirloin brisket
    pork bacon ham sausage sausages salami pepperoni prosciutto ribs chop chops lamb veal venison
    chicken poultry turkey duck wing wings nugget nuggets tender tenders drumstick
    fish salmon trout cod halibut tuna tilapia snapper mackerel sardine anchovy sushi sashimi nigiri
    shrimp prawn prawns crab lobster oyster oysters clam clams mussel mussels scallop scallops calamari
    egg eggs dairy milk cream cheese cheddar mozzarella parmesan brie feta butter ghee yogurt kefir
    rice grain grains wheat flour oat oats oatmeal granola cereal muesli quinoa pasta noodle noodles
    ramen udon soba pho spaghetti lasagna ravioli gnocchi macaroni pizza pizzas calzone stromboli
    sandwich sandwiches sub subs wrap wraps panini toast grilledcheese
    taco tacos burrito burritos quesadilla enchilada nacho nachos salsa guacamole tortilla chips
    curry curries masala tikka tandoori naan biryani samosa vindaloo korma paneer dosa roti
    sushi bento poke teriyaki tempura hibachi teppanyaki ramen dimsum dumpling dumplings bao bun buns
    wok stirfry chowmein padthai laksa bibimbap bulgogi kimchi
    kebab kebabs shawarma falafel gyros pita hummus tzatziki souvlaki baklava dolma
    soup soups stew stews chili chowder broth bisque salad salads coleslaw bowl bowls
    oil olive vinegar sauce gravy ketchup mustard mayo mayonnaise spice spices herb herbs salt pepper
    sugar honey maple syrup jam jelly marmalade peanutbutter almondbutter nut nuts almond walnut pecan
    cashew pistachio hazelnut sunflower pumpkinseed popcorn pretzel crackers
    grubhub ubereats doordash instacart skipthedishes fantuan hungrypanda ritual starbucks timhortons
    tims mcdonalds mcdonald wendys wendy popeyes kfc chipotle qdoba sweetgreen panera subway quiznos
    dominos loblaws sobeys freshco fortinos zehrs costco walmart aldi lidl safeway kroger publix wegmans fox
  `,

  Housing: `
    rent rental rentals lease leasing landlord landlady tenant tenants roommate roommates sublet
    housing house home residence residential dwelling abode apartment apt condo condominium townhouse
    loft studio suite unit duplex triplex bungalow cottage cabin villa mansion estate property properties
    mortgage mortgages escrow deed title equity hoa strata condominiums management mgmt realty realtor
    utility utilities hydro electric electrical electricity power energy lighting watt kwh
    naturalgas propane heating heat furnace boiler radiator thermostat hvac cooling ac aircon
    water sewage sewer wastewater plumbing plumber pipe pipes drain drainage septic well
    waste garbage trash refuse rubbish landfill disposal recycling compost municipal city town county
    tax taxes assessment levy municipalbill
    internet broadband wifi wireless fiber fibre cable ethernet dsl modem router network isp telecom
    telecommunications phone telephone landline mobile cellular carrier airtime wirelessplan roaming
    rogers bell telus fido koodo shaw cogeco videotron teksavvy starlink comcast xfinity verizon at&t tmobile
    enbridge fortis torontohydro bchydro hydroone conedison pge dukeenergy nationalgrid wyse submeter submetering
    paymentus enercare alectra reliance
    insurance insure insured policy premium deductible indemnity coverage homeowner renters landlordpolicy
    intact sonnet belair allstate geico statefarm progressive liberty mutual aviva wawanesa
    repair repairs fix maintenance handyman contractor renovation remodel remodeling carpentry carpenter
    roof roofing shingle gutter siding masonry brick concrete foundation drywall plaster floor flooring
    tile carpet hardwood paint painting painter locksmith lock key alarm security surveillance intercom
    cleaning cleaner cleaners housekeeping maid janitor janitorial laundry drycleaners landscaper lawn
    mowing tree pruning snowplow salting exterminator pest
    storage locker warehouse vault moving mover movers relocation uhaul pod pods
  `,

  Transport: `
    transport transportation transit commute commuting commuter mobility travel trip trips journey voyage
    bus buses coach coaches shuttle shuttles trolley tram trams streetcar streetcars
    subway metro rail railway railroad train trains locomotive monorail skytrain hyperloop amtrak viarail
    presto ttc translink stm metrolinx bart mta mbta metrocard oyster clipper
    taxi taxis cab cabs taxicab limo limousine chauffeur rideshare ride uber lyft grab bolt didi
    car cars auto automobile automotive vehicle vehicles motor motors sedan coupe suv van minivan pickup
    truck trucks lorry fleet motorcycle motorbike moped scooter ebike bike bicycle bicycles cycle cycling
    drive driver driving license registration plate dmv mto inspection smog emission
    fuel fuels gas gasoline petrol diesel biodiesel propane octane ethanol pump refuel refueling
    shell esso petro petrocanada ultramar mobil pioneer chevron exxon texaco bp sunoco marathon valero
    circlekgas husky fasgas co-opgas
    charge charger charging supercharger chargepoint ev electricvehicle kilowatt
    parking park parkade garage valet impark greenp parkwhiz spothero lot permit
    highway freeway expressway turnpike interstate toll tolls etr transponder ezpass bridge tunnel ferry
    ferries boat boats ferryboat dock marina harbour harbor port pier
    flight flights fly flying air airline airlines airways aviation jet aircraft plane airport airports
    terminal gate boarding baggage luggage suitcase carryon lounge tarmac hangar
    aircanada westjet porter flair delta united jetblue southwest alaska lufthansa klm emirates ryanair easyjet
    carwash wash detailing wax polish lube oilchange oilfilter tire tires tyre tyres wheel wheels rim rims
    alignment rotation brake brakes exhaust muffler transmission clutch alternator battery radiator
    mechanic mechanics garage bodyshop collision fender bumper windshield glass towing tow flatbed roadside caa aaa
    rental rentacar hertz avis enterprise budget alamo national thrifty dollar turo zipcar communauto
  `,

  Entertainment: `
    entertain entertainment leisure recreation pastime amusement fun enjoy enjoyment
    movie movies film films cinema cinemas multiplex cineplex amc regal landmark imax screen screening
    theater theatre playhouse stage show shows showtime matinee drama musical opera ballet symphony
    orchestra choir recital concert concerts gig gigs festival festivals tour headline encore
    arena stadium coliseum amphitheater pavilion hall auditorium venue
    ticket tickets ticketing ticketmaster stubhub seatgeek vividseats livenation eventbrite boxoffice pass admission
    music song songs track album albums vinyl record records audio sound acoustic studio dj band
    podcast podcasts radio broadcast stream streaming livestream
    video videos tv television cable channel network series episode season documentary anime cartoon manga
    netflix spotify hulu disney hbo max paramount peacock crunchyroll youtube twitch patreon substack audible kindle
    game games gaming gamer gamers arcade esports console playstation psn xbox nintendo steam epic riot roblox
    dice boardgame tabletop chess cardgame cards puzzle escape laser lasertag paintball airsoft
    bowling alley billiards pool snooker darts karaoke trivia bingo casino poker slots blackjack roulette wagering
    comedy laugh standup improv magic magician circus carnival fairground midway rollercoaster rides
    art arts gallery museum exhibition exhibit sculpture painting pottery ceramics photography
    aquarium zoo safari botanical conservatory planetarium observatory monument landmark heritage
    sport sports athletic athletics stadium match tournament league derby race racing trackfield
    golf golfing drivingrange minigolf tennis squash badminton pickleball basketball soccer football hockey
    baseball cricket rugby volleyball skate skating rink ice-skating rollerblading ski skiing snowboard
    liftpass chalet swim swimming pool aquatics dive diving surf surfing kayak canoe paddleboard raft
    camp camping campsite campground cabin trail hike hiking climb climbing bouldering gym fitness workout
    crossfit pilates yoga barre spin cycling studio spa sauna bathhouse massage wellness relax relaxation
    newspaper news magazine journal press publication comic comics novel audiobook
  `,

  Shopping: `
    shop shopping shopper retail retailer store stores mart plaza mall outlet promenade bazaar emporium
    boutique gallery showroom departmentstore warehouse club wholesale discount liquidation thrift consignment
    merchandise merch goods item items product products supply supplies accessory accessories
    clothes clothing apparel fashion attire garment garments wardrobe outfit wear menswear womenswear kidswear
    shirt shirts tshirt tee tees polo blouse sweater sweaters cardigan hoodie hoodies sweatshirt fleece
    jacket jackets coat coats parka trench blazer blazers suit suits tuxedo dress dresses gown skirt skirts
    pants trousers jeans denim shorts leggings tights activewear sportswear swimwear bikini trunks
    sock socks hosiery underwear lingerie bra boxers briefs pajama pajamas nightwear robe bathrobe
    shoe shoes footwear sneaker sneakers trainer trainers boot boots heel heels pump loafers sandal sandals
    slippers clog flipflop cleat cleats
    hat hats cap caps beanie scarf scarves glove gloves mitten mittens belt belts tie necktie bowtie
    bag bags handbag purse clutch tote backpack satchel briefcase luggage suitcase duffle wallet cardholder
    watch watches timepiece jewelry jewellery ring rings necklace pendant bracelet bangle earring brooch
    glasses eyewear eyeglasses frames lenses contactlenses sunglasses optical optometry
    beauty cosmetic cosmetics makeup lipstick mascara foundation blush eyeshadow skincare moisturizer serum
    cleanser toner sunscreen lotion cream ointment balm perfume cologne fragrance scent deodorant
    salon hair hairdresser barber barbershop manicure pedicure nail nails wax facial lashes brows grooming razor shave
    pharmacy drugstore chemist apothecary medicine medication prescription rx pills tablet capsule syrup
    vitamin vitamins supplement supplements probiotic protein bandage firstaid clinic dental medical wellness
    shoppers rexall pharmaprix cvs walgreens ritedrug londondrugs sephora ulta lush mac bodyshop bathbody
    electronics tech technology gadget gadgets device devices computer computers laptop desktop macbook
    ipad tablet monitor display keyboard mouse webcam printer scanner ink toner harddrive ssd usb
    phonecase screenprotector charger adapter powerbank cable headphones earbuds airpods speaker soundbar
    appliance appliances fridge refrigerator freezer oven stove microwave toaster blender kettle mixer
    washer dryer dishwasher vacuum dyson roomba fan heater humidifier purifier iron steamer
    furniture furnish furnishings sofa couch sectional loveseat chair recliner armchair stool bench table
    diningtable coffee-table desk bookcase bookshelf shelf cabinet dresser nightstand bedframe mattress
    pillow pillows duvet comforter quilt blanket sheets bedding linen linens towel towels bathmat curtain
    blinds rug carpet doormat lamp lighting chandelier bulb candle candles diffuser frame mirror vase clock
    decor decoration ornament wreath centerpiece
    garden gardening lawnmower hose planter pot seeds soil fertilizer mulch patio grill barbeque umbrella
    hardware tool tools toolkit drill saw hammer wrench screwdriver pliers tape measure screw nail bolt
    lumber wood plywood drywall paint stain varnish brush roller ladder tarp
    craft crafts diy hobby sewing fabric yarn thread knitting crochet bead scrapbooking glue scissors
    stationery office paper notebook journal planner diary calendar pen pencil marker highlighter binder
    folder envelope stamp packaging tape box
    book books bookstore literature novel textbook encyclopedia cookbook atlas comicbook
    toy toys doll dolls actionfigure lego blocks boardgame plush stuffedanimal baby nursery stroller crib diaper
    gift gifts gifting present presents souvenir keepsake greetingcard wrapping ribbon balloon balloons partyware
    pet pets dog puppy cat kitten bird fish reptile petfood kibble treats collar leash harness litter
    aquarium tank cage vet veterinary groomer kennel
    amazon amzn target ikea bestbuy apple microsoft nike adidas lululemon aritzia zara hm uniqlo gap
    oldnavy nordstrom winners marshalls homesense tjmaxx structube wayfair etsy temu shein dollarama canadiantire
    homedepot lowes rona staples michaels indigo chapters petco petsmart chewy
  `,
};

// Morphological English suffixes & compound tails for unseen compound words (e.g. "BREADHOUSE", "AUTOWORKS", "BOOKMART")
const MORPHOLOGICAL_SUFFIXES = [
  { cat: "Food", score: 5, suffixes: ["bakery", "bakehouse", "roastery", "roasters", "eatery", "bistro", "kitchen", "grill", "pizzeria", "taqueria", "creamery", "chocolatier", "patisserie", "boulangerie", "deli", "grocer", "grocery", "foods", "food", "eats", "cafe", "coffee", "tea", "teahouse", "brew", "brewery", "pub", "tavern", "diner", "sushi", "ramen", "pizza", "burger", "taco", "steakhouse", "seafood", "noodle", "kitchens", "catering"] },
  { cat: "Housing", score: 5, suffixes: ["hydro", "electric", "electricity", "utility", "utilities", "telecom", "wireless", "mobile", "internet", "broadband", "fiber", "fibre", "plumbing", "heating", "roofing", "realty", "rentals", "apartments", "properties", "mortgage", "insurance", "storage", "locksmith"] },
  { cat: "Transport", score: 5, suffixes: ["transit", "transport", "airlines", "airways", "airport", "shuttle", "taxi", "cab", "motors", "automotive", "auto", "garage", "lube", "tires", "tyres", "carwash", "parking", "parkade", "fuels", "petro", "gas", "freight", "rail", "ferry"] },
  { cat: "Entertainment", score: 5, suffixes: ["cinema", "cinemas", "theater", "theatre", "tickets", "ticketing", "games", "gaming", "arcade", "bowling", "concert", "concerts", "festival", "museum", "gallery", "aquarium", "stadium", "fitness", "yoga", "pilates", "golf", "bowling", "casino", "lounge"] },
  { cat: "Shopping", score: 5, suffixes: ["shop", "shoppe", "store", "stores", "mart", "outlet", "boutique", "pharmacy", "drugs", "drugmart", "apparel", "wear", "clothing", "footwear", "shoes", "books", "bookstore", "bookshop", "hardware", "furniture", "furnishings", "electronics", "jewelers", "jewellers", "jewelry", "jewellery", "salon", "barber", "cosmetics", "optics", "optical", "pets", "petshop", "florist", "flowers", "gifts"] },
];

const CATEGORIES_ORDER = ["Food", "Housing", "Transport", "Entertainment", "Shopping"];

function buildWordSets() {
  const sets = {};
  for (const cat of CATEGORIES_ORDER) {
    const words = CATEGORY_WORD_LISTS[cat]
      .toLowerCase()
      .split(/\s+/)
      .map((w) => w.trim())
      .filter(Boolean);
    sets[cat] = new Set(words);
  }
  return sets;
}

const LEXICON_SETS = buildWordSets();

export const LEXICON_WORD_COUNT = CATEGORIES_ORDER.reduce((sum, cat) => sum + LEXICON_SETS[cat].size, 0);

// Naive light English plural / suffix stemmer for everyday nouns/verbs
function stemCandidates(token) {
  const out = [token];
  if (token.length <= 3) return out;
  if (token.endsWith("ies") && token.length > 4) {
    out.push(`${token.slice(0, -3)}y`);
  } else if (token.endsWith("es") && token.length > 4) {
    out.push(token.slice(0, -2));
    out.push(token.slice(0, -1));
  } else if (token.endsWith("s") && !token.endsWith("ss") && token.length > 3) {
    out.push(token.slice(0, -1));
  }
  if (token.endsWith("ing") && token.length > 5) {
    out.push(token.slice(0, -3));
    out.push(`${token.slice(0, -3)}e`);
  }
  if (token.endsWith("ed") && token.length > 4) {
    out.push(token.slice(0, -2));
    out.push(token.slice(0, -1));
  }
  return out;
}

export function normalizeMerchantKey(rawTitle) {
  let s = String(rawTitle || "").trim();
  if (!s) return "";
  s = s.replace(/^\[[^\]]+\]\s*/g, "");
  s = s
    .replace(/\b(pos purchase|debit card purchase|interac purchase|online purchase|recurring payment|pre-?authorized|autopay|visa debit)\b/gi, " ")
    .replace(/^(sq\s*\*|tst\s*\*|sp\s+|paypal\s*\*|pp\s*\*|wpy\s*\*|cko\s*\*|bt\s*\*|in\s*\*|ls\s+)/i, "");
  s = s
    .replace(/\*+\d+/g, " ")
    .replace(/#\s*[a-z0-9-]+/gi, " ")
    .replace(/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, " ")
    .replace(/\b\d{4,}\b/g, " ")
    .replace(/\b(on|bc|ab|qc|mb|sk|ns|nb|nl|pe|ca|us|usa|can)\b$/i, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = s.split(" ").filter(Boolean).slice(0, 4);
  return words.join(" ");
}

export function classifyMerchantWithLexicon(rawTitle) {
  const cleaned = String(rawTitle || "")
    .replace(/^\[[^\]]+\]\s*/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return { category: "Other", confidence: 0, matchedTerm: null };
  }

  const padded = ` ${cleaned.replace(/-/g, " ")} `;
  const scores = { Food: 0, Housing: 0, Transport: 0, Entertainment: 0, Shopping: 0 };
  const matchedTerms = { Food: null, Housing: null, Transport: null, Entertainment: null, Shopping: null };

  // 1. Multi-word phrase matches (high weight & disambiguates things like "uber eats" vs "uber")
  for (const group of PHRASE_RULES) {
    for (const phrase of group.phrases) {
      const normalizedPhrase = phrase.replace(/-/g, " ");
      if (padded.includes(` ${normalizedPhrase} `)) {
        scores[group.cat] += group.score;
        if (!matchedTerms[group.cat]) matchedTerms[group.cat] = phrase;
      }
    }
  }

  // 2. Exact English lexicon token & plural/gerund stem matches
  const tokens = cleaned
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !/^\d+$/.test(t));

  for (const tok of tokens) {
    const candidates = stemCandidates(tok);
    let tokenMatched = false;

    for (const cat of CATEGORIES_ORDER) {
      const wordSet = LEXICON_SETS[cat];
      const hit = candidates.find((c) => wordSet.has(c));
      if (hit) {
        scores[cat] += 5;
        if (!matchedTerms[cat]) matchedTerms[cat] = tok;
        tokenMatched = true;
      }
    }

    // 3. Compound word suffix/long-prefix fallback (e.g. "breadhouse", "bookshop", "carwash", "greenmart")
    if (!tokenMatched && tok.length >= 6) {
      for (const rule of MORPHOLOGICAL_SUFFIXES) {
        const hitSuffix = rule.suffixes.find(
          (sfx) => tok.endsWith(sfx) || (sfx.length >= 5 && tok.startsWith(sfx))
        );
        if (hitSuffix) {
          scores[rule.cat] += rule.score;
          if (!matchedTerms[rule.cat]) matchedTerms[rule.cat] = tok;
        }
      }
    }
  }

  // 4. Pick highest-scoring category
  let bestCat = "Other";
  let bestScore = 0;
  for (const cat of CATEGORIES_ORDER) {
    if (scores[cat] > bestScore) {
      bestScore = scores[cat];
      bestCat = cat;
    }
  }

  return {
    category: bestScore > 0 ? bestCat : "Other",
    confidence: bestScore,
    matchedTerm: bestScore > 0 ? matchedTerms[bestCat] : null,
  };
}
