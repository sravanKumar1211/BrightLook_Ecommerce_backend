exports.banners = [
  { placement: 'home_tile', title: 'Cement', subtitle: 'Great prices', link: '/collections/cement', bg_color: '#fde68a', position: 1 },
  { placement: 'home_tile', title: 'Wires, MCB & Distribution Boards', subtitle: 'Original products', link: '/collections/wires', bg_color: '#bfdbfe', position: 2 },
  { placement: 'home_tile', title: 'Lighting', subtitle: 'Great prices', link: '/collections/lighting', bg_color: '#fecaca', position: 3 },
  { placement: 'home_tile', title: 'Plywood, MDF & HDHMR', subtitle: 'Great prices', link: '/collections/plywood-mdf-hdhmr', bg_color: '#d9f99d', position: 4 },
  { placement: 'home_tile', title: 'Paints, Putty & Primer', subtitle: 'Great prices', link: '/collections/painting', bg_color: '#e9d5ff', position: 5 },
  { placement: 'home_hero', title: 'Building Floors Since 2000', subtitle: 'Your trusted partner for construction & interiors. Genuine materials delivered in 60 minutes across Nizamabad, Armoor & Kamareddy', cta_label: 'Shop Now', link: '/collections/cement', bg_color: '#01add3', position: 1 },
];

exports.testimonials = [
  { name: 'Mr. Pavan', role: 'Home owner, HSR Layout', quote: 'Cement reached my site before the mason finished lunch. Pricing was better than my local dealer.', position: 1 },
  { name: 'Mr. Vishal', role: 'Contractor, Whitefield', quote: 'Bulk prices and fast delivery help me avoid project delays.', position: 2 },
  { name: 'Mr. Gopal', role: 'Interior designer, Indiranagar', quote: 'Hardware and boards from trusted brands, with GST invoice every time.', position: 3 },
];

const policyShell = (t) => t;
exports.pages = [
  { slug: 'about-us', type: 'page', title: 'About Us', body: 'Bright Look Homes brings 20+ years of residential and commercial construction experience to Telangana. Through our store we deliver genuine construction and interior materials across Nizamabad, Armoor and Kamareddy in 60 minutes - from a single screw to bags of cement. Our network of strategically located warehouses and an electric-vehicle fleet help homeowners, contractors and designers avoid project delays.\n\nWe stock cement, tiles, paints, plywood, electricals, plumbing, hardware and tools from trusted brands, with transparent GST-inclusive pricing and bulk discounts.' },
  { slug: 'contact', type: 'page', title: 'Contact Us', body: 'We are here to help. Use in-app chat for lightning fast support, or call +91 63031 15658 / 96406 36800 or email hello@brightlookhomes.in.\n\nAddress: Bright Look Homes HQ, Nizamabad, Telangana.' },
  { slug: 'shipping-policy', type: 'policy', title: 'Shipping Policy', body: policyShell('Order processing: We confirm and dispatch orders within 20 minutes of confirmation.\n\nDelivery timeframe: Orders placed between 8:00 AM and 8:00 PM are delivered within 60, 90 or 120 minutes to serviceable pincodes in Nizamabad. Orders placed outside these hours are delivered the next business day.\n\nDelivery charges: Orders up to ₹5,000 - ₹199. Orders ₹5,001 to ₹10,000 - ₹149. Orders above ₹10,000 - free.\n\nDelivery schedule: 8:00 AM to 8:00 PM, all days.\n\nTracking: Track your order in the app, or via the live link sent on WhatsApp for web orders.\n\nUndeliverable packages: A re-delivery fee may apply if the address is incorrect.') },
  { slug: 'refund-policy', type: 'policy', title: 'Refund Policy', body: 'Returns are accepted up to 24 hours after delivery for quality issues, damaged products or missing products. The product must be unopened and unused.\n\nReturns are not accepted when the product is fine but was misordered or ordered in excess.\n\nRefunds are processed on approval: prepaid/UPI/card payments go back to the original payment source; COD orders are refunded to the Bright Look Homes wallet or bank account.' },
  { slug: 'privacy-policy', type: 'policy', title: 'Privacy Policy', body: 'We collect your name, phone number, delivery addresses and order history to fulfil orders and improve our service. We never sell personal data. Payment details are handled by our payment partners and are not stored by us. You can request deletion of your account by writing to hello@brightlookhomes.in.' },
  { slug: 'terms-of-service', type: 'policy', title: 'Terms of Service', body: 'By using Bright Look Homes you agree to provide accurate information, pay for orders placed, and accept our shipping and refund policies. Prices and availability may change without notice. Delivery times are estimates and depend on serviceability and demand.' },
  { slug: 'contact-information', type: 'policy', title: 'Contact Information', body: 'Email: hello@brightlookhomes.in\nAddress: Bright Look Homes HQ, Nizamabad, Telangana' },
];

exports.faqs = [
  ['Ordering & App', 'How do I place an order?', 'Browse products, add items to the cart, enter your delivery address and checkout. You can order on the website or app.'],
  ['Ordering & App', 'Do I need an account to order?', 'You can browse without an account. Login with your phone number to checkout, track orders and earn cashback.'],
  ['Ordering & App', 'What payment methods do you accept?', 'Cards, UPI, net banking, wallets and Cash on Delivery in select areas.'],
  ['Ordering & App', 'Is there a minimum order value?', 'No minimum order. Order a single item or bulk supplies.'],
  ['Ordering & App', 'Can I cancel an order?', 'Yes, within 10 minutes of placing it. After that orders are processed for quick delivery.'],
  ['Delivery & Shipping', 'How fast is delivery?', 'Typically 60-120 minutes depending on your pincode and demand.'],
  ['Delivery & Shipping', 'What are your delivery hours?', 'Every day 8:00 AM to 8:00 PM including weekends and holidays.'],
  ['Delivery & Shipping', 'Do you charge delivery fees?', '₹199 up to ₹5,000, ₹149 from ₹5,001 to ₹10,000, free above ₹10,000. Charges are shown at checkout.'],
  ['Delivery & Shipping', 'Can I schedule delivery?', 'Yes: ASAP (60-120 min), a scheduled 2-hour slot, or next-day delivery.'],
  ['Products & Pricing', 'Are the products genuine?', 'Yes. We source directly from brand distributors and provide a GST invoice.'],
  ['Products & Pricing', 'What are bulk prices?', 'Discounted unit prices that unlock when you add the minimum quantity shown on the product page.'],
  ['Returns & Refunds', 'What is the return policy?', 'Returns within 24 hours of delivery for quality issues, damage or missing items. Product must be unopened.'],
].map(([topic, question, answer], i) => ({ topic, question, answer, position: i }));

exports.articles = [
  { slug: 'best-cement-in-india', title: 'Best Cement in India: Types, Grades & Top Brands', category: 'Civil & Interiors', summary: 'Compare OPC and PPC cement by grade and strength, and choose the right brand for slabs, masonry or plastering.', body: 'OPC 53 grade gives high early strength and is preferred for slabs, columns and beams. PPC cement has fly ash, gives a smoother finish, lower heat of hydration and is great for plastering and masonry.\n\nTips: check the manufacturing date, store bags off the floor, and use within 3 months.' },
  { slug: 'plywood-grades-explained', title: 'Plywood Grades Explained: MR vs BWR vs BWP', category: 'Furniture & Architectural Hardware', summary: 'Pick the right plywood for kitchens, wardrobes and bathrooms.', body: 'MR (moisture resistant) is for dry interiors. BWR is for kitchens. BWP (boiling waterproof) is for wet areas. Check ISI marks and thickness (12, 18, 19 mm).' },
  { slug: 'house-wiring-guide', title: 'House Wiring Guide: Wire Sizes for Every Circuit', category: 'Electrical', summary: 'Choose between 1, 1.5, 2.5, 4 and 6 sqmm wires.', body: 'Lighting: 1.0-1.5 sqmm. Power sockets: 2.5 sqmm. AC and geysers: 4 sqmm. Main supply: 6 sqmm. Always use FR/FRLS copper wires from reputed brands.' },
  { slug: 'terrace-waterproofing-steps', title: 'Terrace Waterproofing: Step-by-Step', category: 'Civil & Interiors', summary: 'Prevent leaks with the right coating and process.', body: 'Clean the surface, repair cracks, apply primer, then two coats of waterproof coating with reinforcing mesh at joints. Cure and test with water ponding for 48 hours.' },
  { slug: 'cpvc-vs-upvc', title: 'CPVC vs UPVC Pipes: What to Use Where', category: 'Plumbing, Sanitary & Bath', summary: 'Hot and cold water supply explained.', body: 'CPVC handles hot and cold water up to 93°C. UPVC is for cold water and drainage. Use solvent cement and approved fittings.' },
  { slug: 'budgeting-a-home-build', title: 'How to Budget a Home Build in Nizamabad', category: 'Planning & Advisory', summary: 'Plan costs per sq ft and avoid overruns.', body: 'Use the construction cost calculator to estimate material needs, add 10% buffer, and order in phases to reduce storage and wastage.' },
];

exports.priceLists = [
  ['all-construction-materials-prices', 'Construction Materials Prices', 'All', null, null],
  ['all-cement-prices-nizamabad', 'All Cement Prices Nizamabad', 'Cement', 'cement', null],
  ['birla-super-cement-prices', 'Birla Super Cement Prices', 'Cement', 'cement', 'birla'],
  ['ultratech-cement-prices', 'UltraTech Cement Prices', 'Cement', 'cement', 'ultratech'],
  ['fevicol-prices-nizamabad', 'Fevicol Prices Nizamabad', 'Adhesives', 'fevicol', 'fevicol'],
  ['cabinet-hinges-prices', 'Cabinet Hinges Prices', 'Hardware', 'hinges-channels-handles', null],
  ['ebco-hardware-prices', 'Ebco Hardware Prices', 'Hardware', null, 'ebco'],
  ['hettich-hardware-prices', 'Hettich Hardware Prices', 'Hardware', null, 'hettich'],
  ['door-lock-prices', 'Door Lock Prices', 'Locks', 'door-locks-hardware', null],
  ['anchor-switch-prices', 'Anchor Switch Prices', 'Electrical', 'switches-sockets', 'anchor'],
  ['wire-prices', 'Electrical Wire Prices', 'Electrical', 'wires', null],
].map(([slug, title, group_name, category_slug, brand_slug]) => ({ slug, title, group_name, category_slug, brand_slug }));

// rate per sq ft of built-up area (INR)
const base = { cement: 95, steel: 150, sand_aggregate: 120, bricks_blocks: 80, tiles_flooring: 140, paint: 45, electrical: 110, plumbing: 90, woodwork_hardware: 130, labour: 450 };
const factor = { Nizamabad: 1, Armoor: 0.98, Kamareddy: 0.99, Narayanpet: 0.97, Hyderabad: 1.1 };
exports.calculatorRates = Object.entries(factor).flatMap(([city, f]) =>
  Object.entries(base).map(([item, r]) => ({
    state: 'Telangana',
    city, item, rate_per_sqft: Math.round(r * f),
  }))
);
