// [name, slug, icon]
exports.categories = [
  {
    name: 'Civil & Interiors', slug: 'civil-interiors', icon: '🏗️',
    children: [
      ['Cement & Civil Works', 'cement', '🧱'],
      ['Tile & Stone Installation', 'tiling', '🔲'],
      ['Plywood & Boards', 'plywood-mdf-hdhmr', '🪵'],
      ['Fevicol, Adhesives & Sealants', 'fevicol', '🧴'],
      ['Waterproofing & Repairing', 'waterproofing', '💧'],
      ['Painting', 'painting', '🎨'],
    ],
  },
  {
    name: 'Furniture & Architectural Hardware', slug: 'furniture-hardware', icon: '🔩',
    children: [
      ['Hinges, Channels & Handles', 'hinges-channels-handles', '🚪'],
      ['Modular Kitchen Systems & Fittings', 'kitchen-systems-accessories', '🍳'],
      ['Wardrobe & Bed Hardware', 'wardrobe-bed-fittings', '🛏️'],
      ['Door Hardware & Locks', 'door-locks-hardware', '🔐'],
    ],
  },
  {
    name: 'Electrical', slug: 'electrical', icon: '⚡',
    children: [
      ['Wires, MCB & Electrical Supplies', 'wires', '🔌'],
      ['Switches & Sockets', 'switches-sockets', '🎚️'],
      ['Electrical Conduits', 'electrical-conduit-pipes', '🧵'],
      ['Lighting', 'lighting', '💡'],
    ],
  },
  {
    name: 'Plumbing, Sanitary & Bath', slug: 'plumbing-sanitary', icon: '🚿',
    children: [
      ['CPVC Plumbing & Overhead Tanks', 'plumbing', '🚰'],
      ['Sanitary & Bath Fittings', 'sanitary-bath-fittings', '🛁'],
      ['Overhead Tanks', 'overhead-tanks', '🛢️'],
    ],
  },
  {
    name: 'New Launches', slug: 'new-launches', icon: '✨',
    children: [
      ['Kitchen Sinks & Faucets', 'kitchen-sinks-faucets', '🚰'],
      ['Home Appliances', 'home-appliances-power-backup', '🔥'],
      ['CCTV & Networking', 'cameras', '📹'],
      ['Power Tools & General Hardware', 'general-hardware-tools', '🛠️'],
      ['Safety & Workwear', 'shoes-gloves', '🦺'],
      ['Welding', 'welding-consumables', '🔥'],
    ],
  },
];

exports.brands = [
  'Ultratech', 'Adani ACC', 'Maha', 'Priya', 'Ramco', 'Birla', 'JSW', 'Alagar', 'Saint-Gobain Gyproc', 'TRUEGRIT',
  'MYK Laticrete', 'Roff', 'Asian Paints', 'Berger', 'Fevicol', 'Dr. Fixit', 'Sainik', 'Greenply',
  'Finolex', 'Polycab', 'Havells', 'Anchor', 'Philips', 'Wipro', 'Ebco', 'Hettich', 'Godrej', 'Dorset',
  'Ashirvad', 'Astral', 'Jaquar', 'Cera', 'Sintex', 'GM Modular', 'AO Smith', 'CP Plus', 'TP-Link', 'Aristo',
  'Bosch', 'Stanley', 'Crompton', 'Tata', 'Generic',
];

// [pincode, area, warehouse index, eta]
exports.pincodes = [
  ['503001', 'Nizamabad City', 0, 60], ['503002', 'Khaleelwadi', 0, 60], ['503003', 'Dichpally', 0, 90],
  ['503175', 'Vinayak Nagar', 0, 60], ['503224', 'Armoor', 1, 60], ['503186', 'Balkonda', 1, 90],
  ['503185', 'Bodhan', 0, 90], ['503111', 'Kamareddy', 2, 60], ['503121', 'Banswada', 2, 90],
  ['509210', 'Narayanpet', 2, 120], ['500001', 'Hyderabad Central', 2, 120],
];

const FD = 'Free Delivery on ₹1000+';
void FD;

/*
 * product fields: title, brand, cats[], price, mrp, bulk, bulkQty, spec (card chip), sold, tags, attrs (filters),
 * options {Name:[values]}, deltas {variantTitle: priceDelta}, deal, isNew, soldOut, pack, gst
 */
exports.products = [
  // ----- CEMENT -----
  { title: 'Ultratech PPC Cement, 50 Kg Bag', handle: 'ultratech-ppc-cement', brand: 'Ultratech', cats: ['cement'], price: 410, mrp: 450, bulk: 380, bulkQty: 20, spec: 'Fewer cracks', sold: '2.0 Lakh+ sold', deal: true, pack: '50 Kg', gst: 28, attrs: { Type: 'PPC', Pack: '50 Kg' } },
  { title: 'Adani ACC Suraksha Power PPC Cement, 50 Kg Bag', brand: 'Adani ACC', cats: ['cement'], price: 370, mrp: 420, bulk: 350, bulkQty: 20, spec: 'No Hairline Cracks', pack: '50 Kg', gst: 28, attrs: { Type: 'PPC', Pack: '50 Kg' } },
  { title: 'Priya PPC Cement, 50 Kg Bag', brand: 'Priya', cats: ['cement'], price: 360, mrp: 380, bulk: 335, bulkQty: 20, spec: 'Low Heat', sold: '1.1 Lakh+ sold', pack: '50 Kg', gst: 28, attrs: { Type: 'PPC', Pack: '50 Kg' } },
  { title: 'Maha PPC Cement, 50 Kg Bag', brand: 'Maha', cats: ['cement'], price: 360, mrp: 380, bulk: 335, bulkQty: 20, spec: 'Smooth Finish', sold: '1.1 Lakh+ sold', pack: '50 Kg', gst: 28, attrs: { Type: 'PPC', Pack: '50 Kg' } },
  { title: 'Ramco Supergrade PPC Cement, 50 Kg Bag', brand: 'Ramco', cats: ['cement'], price: 395, mrp: 420, spec: '12-15 sqm/bag', pack: '50 Kg', gst: 28, attrs: { Type: 'PPC', Pack: '50 Kg' } },
  { title: 'Maha Cement OPC 53 Grade Cement, 50 Kg Bag', brand: 'Maha', cats: ['cement'], price: 390, mrp: 430, bulk: 375, bulkQty: 20, spec: 'Use in 3 months', pack: '50 Kg', gst: 28, attrs: { Type: 'OPC', Grade: '53', Pack: '50 Kg' } },
  { title: 'Birla Super OPC 53 Grade Cement, 50 Kg Bag', brand: 'Birla', cats: ['cement'], price: 450, mrp: 490, bulk: 430, bulkQty: 20, pack: '50 Kg', gst: 28, attrs: { Type: 'OPC', Grade: '53', Pack: '50 Kg' } },
  { title: 'Priya OPC 53 Grade Cement, 50 Kg Bag', brand: 'Priya', cats: ['cement'], price: 390, mrp: 410, bulk: 375, bulkQty: 20, spec: 'Monsoon-Ready', pack: '50 Kg', gst: 28, attrs: { Type: 'OPC', Grade: '53', Pack: '50 Kg' } },
  { title: 'Birla White Cement', brand: 'Birla', cats: ['cement'], price: 40, mrp: 40, spec: '370-400 Blaine', options: { 'Pack Size': ['1 Kg', '5 Kg', '25 Kg'] }, deltas: { '5 Kg': 160, '25 Kg': 860 }, gst: 28, attrs: { Type: 'White' } },
  { title: 'TRUEGRIT Triple Washed M-Sand (Plastering Grade / P-Sand) - 25kg Bag', brand: 'TRUEGRIT', cats: ['cement'], price: 150, mrp: 150, spec: '10-12 sqft/bag', pack: '25 Kg', attrs: { Type: 'Sand' } },
  { title: 'Alagar Super Plast Gypsum Plaster, 25 Kg Bag', brand: 'Alagar', cats: ['cement'], price: 295, mrp: 315, bulk: 275, spec: 'No water curing', sold: '10k+ sold', pack: '25 Kg', attrs: { Type: 'Plaster' } },
  { title: 'JSW Enduro Plast Ready Mix Plaster, 40 Kg Bag', brand: 'JSW', cats: ['cement'], price: 305, mrp: 340, bulk: 285, spec: '0.20 kg/sq ft/mm', sold: '10k+ sold', pack: '40 Kg', attrs: { Type: 'Plaster' } },
  { title: 'JSW Block Grip AAC Block Jointing Mortar/Adhesive, 40 Kg Bag', brand: 'JSW', cats: ['cement'], price: 415, mrp: 450, bulk: 395, spec: '2-3 hr work time', pack: '40 Kg', attrs: { Type: 'Mortar' } },
  { title: 'Saint-Gobain Gyproc Xpert+ Gypsum Punning Plaster, 25 Kg', brand: 'Saint-Gobain Gyproc', cats: ['cement'], price: 395, mrp: 440, spec: 'Paint-Ready', pack: '25 Kg', attrs: { Type: 'Plaster' } },

  // ----- TILING / ADHESIVES -----
  { title: 'MYK Laticrete 303 Grey Tile Adhesive, 20Kg Bag', handle: 'myk-laticrete-303-grey-tile-adhesive', brand: 'MYK Laticrete', cats: ['tiling'], price: 255, mrp: 300, bulk: 235, spec: 'Interior dry', deal: true, pack: '20 Kg', attrs: { Type: 'Adhesive', Colour: 'Grey' } },
  { title: 'Roff T01 NCA Tile Adhesive, Grey, 30 Kg Bag', brand: 'Roff', cats: ['tiling'], price: 430, mrp: 460, bulk: 410, spec: 'Polymer-modified', pack: '30 Kg', attrs: { Type: 'Adhesive', Colour: 'Grey' } },
  { title: 'Roff T02 NSA Tile Adhesive, Grey, 30 Kg Bag', brand: 'Roff', cats: ['tiling'], price: 740, mrp: 780, bulk: 715, spec: '8-12 sqm/bag', pack: '30 Kg', attrs: { Type: 'Adhesive', Colour: 'Grey' } },
  { title: 'Roff T34 Starlike Epoxy Tile Grout', brand: 'Roff', cats: ['tiling'], price: 800, mrp: 1375, spec: 'Italian Quartz', isNew: true, deal: true, options: { Colour: ['Ivory', 'Grey', 'Black', 'Beige'] }, attrs: { Type: 'Grout' } },

  // ----- PLYWOOD -----
  { title: 'Sainik MR Grade Plywood 19mm, 8x4 ft', brand: 'Sainik', cats: ['plywood-mdf-hdhmr'], price: 3250, mrp: 3900, bulk: 3100, bulkQty: 5, spec: 'Termite resistant', options: { Thickness: ['12 mm', '19 mm'] }, deltas: { '12 mm': -900 }, attrs: { Type: 'MR', Size: '8x4 ft' } },
  { title: 'Greenply Club Prime BWP Plywood, 8x4 ft', brand: 'Greenply', cats: ['plywood-mdf-hdhmr'], price: 4650, mrp: 5400, spec: 'Boiling waterproof', options: { Thickness: ['12 mm', '18 mm'] }, deltas: { '12 mm': -1100 }, attrs: { Type: 'BWP', Size: '8x4 ft' } },
  { title: 'HDHMR Board 18mm Pre-Laminated, 8x4 ft', brand: 'Generic', cats: ['plywood-mdf-hdhmr'], price: 3100, mrp: 3600, spec: 'Moisture proof', attrs: { Type: 'HDHMR', Size: '8x4 ft' } },

  // ----- ADHESIVES -----
  { title: 'Fevicol SH Synthetic Resin Adhesive', brand: 'Fevicol', cats: ['fevicol'], price: 215, mrp: 245, spec: 'Strong bond', options: { Pack: ['500 g', '1 Kg', '5 Kg'] }, deltas: { '1 Kg': 190, '5 Kg': 1090 }, sold: '50k+ sold', attrs: { Type: 'Wood adhesive' } },
  { title: 'Fevicol Marine Waterproof Adhesive, 1 Kg', brand: 'Fevicol', cats: ['fevicol'], price: 420, mrp: 470, spec: 'Waterproof', attrs: { Type: 'Wood adhesive' } },

  // ----- WATERPROOFING -----
  { title: 'Dr. Fixit Pidiproof LW+ Waterproofing Admixture', brand: 'Dr. Fixit', cats: ['waterproofing'], price: 310, mrp: 345, spec: 'Integral waterproofing', options: { Pack: ['1 L', '5 L', '20 L'] }, deltas: { '5 L': 1150, '20 L': 4500 }, sold: '20k+ sold', attrs: { Type: 'Admixture' } },
  { title: 'Dr. Fixit Roofseal Waterproof Coating, White', brand: 'Dr. Fixit', cats: ['waterproofing'], price: 1450, mrp: 1650, spec: 'Terrace coating', options: { Pack: ['4 L', '10 L'] }, deltas: { '10 L': 2950 }, attrs: { Type: 'Coating' } },

  // ----- PAINT -----
  { title: 'Asian Paints Apex Ultima Protek Ultra-Premium Exterior Emulsion, Base White', handle: 'asian-paints-apex-ultima-protek-base-white', brand: 'Asian Paints', cats: ['painting'], price: 574, mrp: 574, spec: 'Bridges 2 mm', deal: true, options: { Pack: ['1 L', '4 L', '10 L', '20 L'] }, deltas: { '4 L': 1700, '10 L': 4450, '20 L': 8700 }, attrs: { Type: 'Exterior emulsion' } },
  { title: 'Asian Paints Tractor Emulsion Interior, White', brand: 'Asian Paints', cats: ['painting'], price: 610, mrp: 680, spec: 'Smooth matte', options: { Pack: ['4 L', '10 L', '20 L'] }, deltas: { '10 L': 800, '20 L': 2100 }, attrs: { Type: 'Interior emulsion' } },
  { title: 'Berger Bison Acrylic Distemper, White', brand: 'Berger', cats: ['painting'], price: 1150, mrp: 1260, spec: 'Budget interior', options: { Pack: ['10 L', '20 L'] }, deltas: { '20 L': 1050 }, attrs: { Type: 'Interior emulsion' } },
  { title: 'Birla White Wall Care Putty, 20 Kg', brand: 'Birla', cats: ['painting'], price: 850, mrp: 950, spec: 'White cement based', pack: '20 Kg', attrs: { Type: 'Putty' } },

  // ----- FURNITURE HARDWARE -----
  { title: 'Ebco Soft Close Hinge, Clip-on, 3D Adjustable', brand: 'Ebco', cats: ['hinges-channels-handles'], price: 185, mrp: 260, spec: 'Soft close', options: { Type: ['Full overlay', 'Half overlay', 'Inset'] }, attrs: { Type: 'Hinge' }, sold: '10k+ sold' },
  { title: 'Hettich Telescopic Drawer Channel', brand: 'Hettich', cats: ['hinges-channels-handles'], price: 220, mrp: 310, spec: 'Ball bearing', options: { Length: ['12 inch', '16 inch', '20 inch'] }, deltas: { '16 inch': 40, '20 inch': 90 }, attrs: { Type: 'Channel' } },
  { title: 'Ebco Aluminium Profile Cabinet Handle', brand: 'Ebco', cats: ['hinges-channels-handles'], price: 240, mrp: 360, options: { Length: ['128 mm', '160 mm', '224 mm'] }, attrs: { Type: 'Handle' } },
  { title: 'Hettich Tandem Box Kitchen Drawer System', brand: 'Hettich', cats: ['kitchen-systems-accessories'], price: 2850, mrp: 3600, spec: 'Soft close', attrs: { Type: 'Tandem' } },
  { title: 'Ebco Stainless Steel Pull-out Basket, 4 Shelf', brand: 'Ebco', cats: ['kitchen-systems-accessories'], price: 5450, mrp: 7200, attrs: { Type: 'Basket' } },
  { title: 'Ebco Wardrobe Pull-down Rod', brand: 'Ebco', cats: ['wardrobe-bed-fittings'], price: 1850, mrp: 2600, spec: 'Hanging rod lift', attrs: { Type: 'Wardrobe fitting' } },
  { title: 'Godrej Ultra XL+ Mortise Lock Set', brand: 'Godrej', cats: ['door-locks-hardware'], price: 2450, mrp: 3250, spec: '7 lever', attrs: { Type: 'Mortise lock' } },
  { title: 'Dorset Stainless Steel Tower Bolt', brand: 'Dorset', cats: ['door-locks-hardware'], price: 120, mrp: 165, options: { Size: ['4 inch', '6 inch', '8 inch'] }, deltas: { '6 inch': 40, '8 inch': 90 }, attrs: { Type: 'Bolt' } },

  // ----- ELECTRICAL -----
  { title: 'Finolex Silver FR Wire', handle: 'finolex-silver-fr-wire', brand: 'Finolex', cats: ['wires'], price: 1731, mrp: 2838, spec: '50 Options', deal: true, options: { 'Coil Size': ['90 Meters', '180 Meters'], 'Wire Thickness': ['1 Sqmm', '1.5 Sqmm', '2.5 Sqmm', '4 Sqmm'], Colour: ['Red', 'Black', 'Blue', 'Green'] }, attrs: { Type: 'FR wire' } },
  { title: 'Polycab Maxima+ FRLS Wire, 90 m Coil', brand: 'Polycab', cats: ['wires'], price: 2150, mrp: 3150, spec: 'FRLS insulation', options: { 'Wire Thickness': ['1 Sqmm', '1.5 Sqmm', '2.5 Sqmm'], Colour: ['Red', 'Black', 'Blue'] }, deltas: {}, attrs: { Type: 'FRLS wire' } },
  { title: 'Havells 32A Double Pole MCB', brand: 'Havells', cats: ['wires'], price: 420, mrp: 560, attrs: { Type: 'MCB' } },
  { title: 'Anchor Roma Classic 6A Switch, White', brand: 'Anchor', cats: ['switches-sockets'], price: 38, mrp: 52, options: { Module: ['1 way', '2 way'] }, deltas: { '2 way': 12 }, attrs: { Type: 'Switch' } },
  { title: 'Finolex PVC Electrical Conduit Pipe, 25 mm, 3 m', brand: 'Finolex', cats: ['electrical-conduit-pipes'], price: 95, mrp: 120, attrs: { Type: 'Conduit' } },
  { title: 'Wipro Alpha Trimless Black COB LED Spotlight (2 Years Warranty)', handle: 'wipro-alpha-trimless-black-cob-led-spotlight', brand: 'Wipro', cats: ['lighting'], price: 689, mrp: 950, spec: 'Inbuilt driver', deal: true, options: { Wattage: ['5W', '7W', '10W', '12W'] }, deltas: { '7W': 60, '10W': 130, '12W': 210 }, warranty: '2 Years', attrs: { Type: 'Spotlight' } },
  { title: 'Philips Ultra Glow 3-in-1 LED Downlight, Round', handle: 'philips-ultra-glow-3-in-1-led-downlight', brand: 'Philips', cats: ['lighting'], price: 610, mrp: 950, spec: '25,000 hr life', deal: true, options: { Wattage: ['10W', '15W'] }, deltas: { '15W': 190 }, attrs: { Type: 'Downlight' } },
  { title: 'Crompton Hill Briz Ceiling Fan, 1200 mm', brand: 'Crompton', cats: ['lighting'], price: 2150, mrp: 2900, spec: '5 star', attrs: { Type: 'Fan' } },

  // ----- PLUMBING -----
  { title: 'Ashirvad CPVC Pipe, 1 inch, 3 m', brand: 'Ashirvad', cats: ['plumbing'], price: 685, mrp: 820, spec: 'Hot & cold water', options: { Size: ['0.5 inch', '0.75 inch', '1 inch'] }, deltas: { '0.5 inch': -330, '0.75 inch': -150 }, attrs: { Type: 'CPVC pipe' } },
  { title: 'Astral CPVC Pro Elbow Fitting', brand: 'Astral', cats: ['plumbing'], price: 38, mrp: 52, options: { Size: ['0.5 inch', '0.75 inch', '1 inch'] }, deltas: { '0.75 inch': 20, '1 inch': 45 }, attrs: { Type: 'Fitting' } },
  { title: 'Jaquar Florentine Prime Kitchen Sink Cock, Chrome', handle: 'jaquar-florentine-prime-kitchen-sink-cock', brand: 'Jaquar', cats: ['kitchen-sinks-faucets', 'sanitary-bath-fittings'], price: 1848, mrp: 2350, spec: '500hr Salt Spray', deal: true, options: { Mounting: ['Wall mount', 'Table mount'] }, deltas: { 'Table mount': 300 }, attrs: { Type: 'Faucet', Finish: 'Chrome' } },
  { title: 'Cera Wall Hung Water Closet, White', brand: 'Cera', cats: ['sanitary-bath-fittings'], price: 6250, mrp: 8400, attrs: { Type: 'WC' } },
  { title: 'Sintex Triple Layer Water Tank, 1000 L', brand: 'Sintex', cats: ['overhead-tanks'], price: 7850, mrp: 9100, spec: '3 layer UV', options: { Capacity: ['500 L', '1000 L', '2000 L'] }, deltas: { '500 L': -3900, '2000 L': 7400 }, attrs: { Type: 'Tank' } },

  // ----- NEW LAUNCHES / MISC -----
  { title: 'TP-Link Archer C6 Wi-Fi Router', handle: 'tp-link-archer-c6-wi-fi-router', brand: 'TP-Link', cats: ['cameras'], price: 2899, mrp: 4999, spec: 'MU-MIMO', deal: true, warranty: '3 Years', attrs: { Type: 'Router' } },
  { title: 'CP Plus 2MP IP Bullet Camera with Audio, 3.6mm Lens', handle: 'cp-plus-2mp-ip-bullet-camera', brand: 'CP Plus', cats: ['cameras'], price: 3555, mrp: 6500, bulk: 3430, bulkQty: 4, spec: 'Built-in mic', deal: true, attrs: { Type: 'Camera' } },
  { title: 'Powder Coated 5 Shelf Slotted Angle Storage Rack, 6ft x 3ft x 1ft, Mild Steel, 30 kg per Shelf', handle: 'slotted-angle-storage-rack-5-shelf', brand: 'Generic', cats: ['general-hardware-tools'], price: 3979, mrp: 6999, bulk: 3759, bulkQty: 3, spec: 'Ships flat', deal: true, attrs: { Type: 'Rack' } },
  { title: 'GM Modular Aeris Plus 15L Vertical Storage Water Heater (Geyser), BEE 5-Star', handle: 'gm-aeris-plus-15l-geyser', brand: 'GM Modular', cats: ['home-appliances-power-backup'], price: 6449, mrp: 15750, bulk: 6399, bulkQty: 2, spec: '8 bar, High-Rise', deal: true, attrs: { Type: 'Geyser' } },
  { title: 'AO Smith Elegance Prime Neo Vertical Water Heater - 15L', brand: 'AO Smith', cats: ['home-appliances-power-backup'], price: 8129, mrp: 11900, spec: 'Incoloy element', deal: true, attrs: { Type: 'Geyser' } },
  { title: 'Aristo Wheel Waste Bin with Pedal 65L', brand: 'Aristo', cats: ['general-hardware-tools'], price: 2185, mrp: 2185, deal: true, soldOut: true, options: { Colour: ['Grey', 'Blue', 'Green', 'Red'] }, attrs: { Type: 'Bin' } },
  { title: 'Bosch GSB 500 RE Impact Drill, 500W', brand: 'Bosch', cats: ['general-hardware-tools'], price: 2650, mrp: 3200, spec: '13 mm chuck', isNew: true, warranty: '1 Year', attrs: { Type: 'Drill' } },
  { title: 'Stanley 5 m Measuring Tape', brand: 'Stanley', cats: ['general-hardware-tools'], price: 320, mrp: 399, attrs: { Type: 'Tape' } },
  { title: 'Tata Safety Gumboots, Size 8-10', brand: 'Tata', cats: ['shoes-gloves'], price: 480, mrp: 650, options: { Size: ['8', '9', '10'] }, attrs: { Type: 'Boots' } },
  { title: 'Welding Electrode E6013, 3.15 mm (Pack of 5 Kg)', brand: 'Generic', cats: ['welding-consumables'], price: 720, mrp: 850, attrs: { Type: 'Electrode' } },
];
