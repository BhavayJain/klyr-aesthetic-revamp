export interface Ingredient {
	slug: string;
	tag: string;
	name: string;
	readout: string;
	code: string;
	molecule: string;
	summary: [string, string];
	discover: string[];
}

export const INGREDIENTS: Ingredient[] = [
	{
		slug: 'taurine',
		tag: 'INGREDIENT_01',
		name: 'TAURINE',
		readout: '1000 MG / SERVING',
		code: 'TAU-01 // BATCH 04.2',
		molecule: 'taurine',
		summary: [
			'Taurine is a sulfur-containing amino acid found naturally in the body and in foods such as fish and meat. It is one of the most abundant free amino acids in human tissue.',
			'KLYR uses a pure, vegan-synthesised taurine. Each bottle contains 1000 mg, blended to dissolve completely clear with no aftertaste.',
		],
		discover: ['1000 MG', 'VEGAN SYNTHESIS', 'TASTE NEUTRAL'],
	},
	{
		slug: 'l-theanine',
		tag: 'INGREDIENT_02',
		name: 'L-THEANINE',
		readout: '200 MG / SERVING',
		code: 'THN-02 // BATCH 04.2',
		molecule: 'ltheanine',
		summary: [
			'L-Theanine is an amino acid that occurs naturally in tea leaves. It is the compound responsible for the savoury, umami character of green tea.',
			'KLYR pairs 200 mg of L-theanine with caffeine in a ratio commonly used in tea itself. It dissolves clear and adds no flavour of its own.',
		],
		discover: ['200 MG', 'FROM TEA', 'PAIRS WITH CAFFEINE'],
	},
	{
		slug: 'b-complex',
		tag: 'INGREDIENT_03',
		name: 'B-COMPLEX VITAMINS',
		readout: 'B6 + B12 / 100% NRV',
		code: 'BCX-03 // BATCH 04.2',
		molecule: 'bcomplex',
		summary: [
			'B vitamins are a group of water-soluble nutrients that the body does not store in large amounts, so they are replenished through diet each day.',
			'KLYR includes vitamins B6 and B12 at 100% of the nutrient reference value, in forms chosen for stability in a clear liquid.',
		],
		discover: ['B6 + B12', '100% NRV', 'WATER SOLUBLE'],
	},
	{
		slug: 'electrolytes',
		tag: 'INGREDIENT_04',
		name: 'ELECTROLYTES',
		readout: 'NA+ K+ MG2+ CA2+ CL-',
		code: 'ELY-04 // BATCH 04.2',
		molecule: 'electrolytes',
		summary: [
			'Electrolytes are minerals that carry an electric charge when dissolved in water. Sodium, potassium, magnesium and calcium are the ones lost most noticeably through sweat.',
			'KLYR balances five ions around its water base, dosed for everyday drinking rather than endurance sport. No salty taste.',
		],
		discover: ['5 IONS', 'BALANCED RATIO', 'NO SALTY TASTE'],
	},
	{
		slug: 'vitamin-c',
		tag: 'INGREDIENT_05',
		name: 'VITAMIN C',
		readout: '80 MG / SERVING',
		code: 'VTC-05 // BATCH 04.2',
		molecule: 'vitaminc',
		summary: [
			'Vitamin C, or ascorbic acid, is a water-soluble vitamin found in citrus fruit, berries and many vegetables. It also protects the formula itself from oxidation.',
			'Each bottle of KLYR contains 80 mg of ascorbic acid, which is 100% of the nutrient reference value.',
		],
		discover: ['80 MG', '100% NRV', 'ASCORBIC ACID'],
	},
	{
		slug: 'zero-sugar',
		tag: 'INGREDIENT_06',
		name: 'ZERO SUGAR',
		readout: '0 G SUGAR / 4 KCAL',
		code: 'ZRO-06 // BATCH 04.2',
		molecule: 'zerosugar',
		summary: [
			'All the benefits. None of the sugar. KLYR contains no added sugar and no sugar at all — 0 g per bottle, 4 kcal in total.',
			'Sweetness comes from a small amount of stevia leaf extract, balanced so the flavour stays clean and dry rather than sweet.',
		],
		discover: ['0 G SUGAR', '4 KCAL', 'STEVIA LEAF'],
	},
	{
		slug: 'caffeine',
		tag: 'INGREDIENT_07',
		name: 'CAFFEINE',
		readout: '150 MG / SERVING',
		code: 'CAF-07 // BATCH 04.2',
		molecule: 'caffeine',
		summary: [
			'Caffeine is a natural alkaloid found in coffee beans, tea and cacao. Its molecule is small, bitter and completely water-soluble.',
			'KLYR uses natural caffeine extracted from green coffee beans — 150 mg per bottle, roughly two espressos, released alongside L-theanine.',
		],
		discover: ['150 MG', 'GREEN COFFEE', 'WITH L-THEANINE'],
	},
];

export const DROP_POSITIONS: [number, number, number][] = [
	[-4.6, 4.0, -60],
	[4.2, 4.6, -105],
	[-3.8, 3.6, -150],
	[4.6, 4.8, -195],
	[-4.4, 4.2, -240],
	[3.8, 4.9, -285],
	[0, 4.4, -330],
];

export const SOCIAL_LINKS: { name: string; url: string | null }[] = [
	{ name: 'BUY', url: 'https://klyrhydration.store/' },
	{ name: 'INSTAGRAM', url: 'https://instagram.com/klyr.hydration' },
	{ name: 'X', url: null },
	{ name: 'LINKEDIN', url: null },
];

export const MANIFESTO =
	'Hydration is infrastructure. KLYR builds functional water for people who think, train and ship. Hydrate. Focus. Perform.';

export const PRODUCT = {
	price: '₹59',
	size: '300 ml',
	calories: '4 kcal',
	sugar: '0 g',
	caffeine: '150 mg',
	sweetener: 'stevia leaf extract',
	vegan: true,
};

export const PACK = {
	name: 'PACK OF 4',
	price: '₹229',
	perBottle: '₹57.25',
};

/** Verified business facts supplied by the client. Items marked null are still pending. */
export const BUSINESS = {
	brand: 'KLYR™',
	tagline: 'HYDRATE. FOCUS. PERFORM.',
	// TODO: verify exact legal spelling against registration documents before launch
	legalName: 'Patkai Ventures OPC Pvt Ltd',
	address: 'Bapuji Nagar, Jorhat, Assam',
	email: 'patkaiproducts@gmail.com',
	store: 'https://klyrhydration.store/',
	storeLabel: 'klyrhydration.store',
	phone: null as string | null,
	fssai: null as string | null,
	shipping: {
		coverage: 'All India',
		courier: 'Shiprocket',
		freeAbove: '₹499',
		eta: '5–10 business days',
	},
	replacementWindow: '48 hours',
	paymentGateway: 'Razorpay',
	paymentsLive: false,
};

export const FLAVORS = [
	{ name: 'BLUE LAGOON', accent: '#7FD4FF' },
	{ name: 'RASPBERRY RUSH', accent: '#FF4F9A' },
];
