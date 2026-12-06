/**
 * Shared verified shop branding and product catalog definitions used by both
 * seed.js and demoData.js so every seeded listing uses an exact local asset.
 */

const SHOP_ASSETS_BY_CATEGORY = {
  Electronics: {
    logo: '/images/shops/logo-technova.svg',
    coverImage: '/images/shops/cover-technova.jpg',
  },
  Fashion: {
    logo: '/images/shops/logo-urbanthreads.svg',
    coverImage: '/images/shops/cover-urbanthreads.jpg',
  },
  'Home & Kitchen': {
    logo: '/images/shops/logo-homecraft.svg',
    coverImage: '/images/shops/cover-homecraft.jpg',
  },
  'Sports & Fitness': {
    logo: '/images/shops/logo-sportzone.svg',
    coverImage: '/images/shops/cover-sportzone.jpg',
  },
  'Beauty & Personal Care': {
    logo: '/images/shops/logo-glowup.svg',
    coverImage: '/images/shops/cover-glowup.jpg',
  },
};

export const getShopAssets = (category) =>
  SHOP_ASSETS_BY_CATEGORY[category] || SHOP_ASSETS_BY_CATEGORY.Electronics;

const SHARED_TECH_PRODUCTS = {
  smartTv: {
    name: 'TechNova 4K Smart TV 43"',
    brand: 'TechNova',
    category: 'Electronics',
    subCategory: 'Television',
    price: 27999,
    mrp: 34999,
    type: 'Television',
    color: 'Black',
    tags: ['smart tv', '4k', 'cinema'],
    image: '/images/products/technova-4k-smart-tv-43.jpg',
  },
  zenbook: {
    name: 'ZenBook Air Laptop 14"',
    brand: 'ZenTech',
    category: 'Electronics',
    subCategory: 'Laptop',
    price: 64999,
    mrp: 74999,
    type: 'Laptop',
    color: 'Silver',
    tags: ['laptop', 'work', 'portable'],
    image: '/images/products/zenbook-air-laptop-14.jpg',
  },
  pixelpro: {
    name: 'PixelPro Smartphone 5G',
    brand: 'PixelPro',
    category: 'Electronics',
    subCategory: 'Smartphone',
    price: 32999,
    mrp: 39999,
    type: 'Smartphone',
    color: 'Blue',
    tags: ['5g', 'camera', 'android'],
    image: '/images/products/pixelpro-smartphone-5g.jpg',
  },
  monitor: {
    name: 'ClearView Gaming Monitor 27"',
    brand: 'GameOn',
    category: 'Electronics',
    subCategory: 'Monitor',
    price: 18999,
    mrp: 22999,
    type: 'Monitor',
    color: 'Black',
    tags: ['gaming', 'display', '144hz'],
    image: '/images/products/clearview-gaming-monitor-27.jpg',
  },
  rapidPowerBank: {
    name: 'RapidCharge Power Bank 20000mAh',
    brand: 'VoltMax',
    category: 'Electronics',
    subCategory: 'Power Bank',
    price: 1799,
    mrp: 2499,
    type: 'Power Bank',
    color: 'White',
    tags: ['charging', 'travel', 'battery'],
    image: '/images/products/rapidcharge-power-bank-20000mah.jpg',
  },
};

export const DEMO_PRODUCTS = [
  {
    name: 'Demo Wireless Earbuds',
    brand: 'SoundCore',
    category: 'Electronics',
    subCategory: 'Audio',
    type: 'Earbuds',
    color: 'Black',
    price: 2499,
    mrp: 3499,
    tags: ['wireless', 'audio', 'bluetooth'],
    image: '/images/products/demo-wireless-earbuds.jpg',
  },
  {
    name: 'Demo Fitness Smartwatch',
    brand: 'PulseFit',
    category: 'Electronics',
    subCategory: 'Wearables',
    type: 'Smartwatch',
    color: 'Midnight',
    price: 5999,
    mrp: 7999,
    tags: ['watch', 'fitness', 'wearable'],
    image: '/images/products/demo-fitness-smartwatch.jpg',
  },
  {
    name: 'Demo Portable Power Bank',
    brand: 'VoltMax',
    category: 'Electronics',
    subCategory: 'Accessories',
    type: 'Power Bank',
    color: 'Silver',
    price: 1799,
    mrp: 2299,
    tags: ['charging', 'travel', 'battery'],
    image: '/images/products/demo-portable-power-bank.jpg',
  },
  {
    name: 'Demo Bluetooth Speaker',
    brand: 'SoundCore',
    category: 'Electronics',
    subCategory: 'Audio',
    type: 'Speaker',
    color: 'Blue',
    price: 3299,
    mrp: 4499,
    tags: ['speaker', 'bluetooth', 'music'],
    image: '/images/products/demo-bluetooth-speaker.jpg',
  },
  SHARED_TECH_PRODUCTS.smartTv,
  SHARED_TECH_PRODUCTS.zenbook,
  SHARED_TECH_PRODUCTS.pixelpro,
  SHARED_TECH_PRODUCTS.monitor,
  SHARED_TECH_PRODUCTS.rapidPowerBank,
];

export const CATALOG = {
  Electronics: [
    { name: 'NovaPulse Wireless Earbuds', brand: 'SoundCore', price: 2499, mrp: 3999, type: 'Earbuds', color: 'Black', tags: ['bluetooth', 'audio', 'wireless'], image: '/images/products/demo-wireless-earbuds.jpg' },
    SHARED_TECH_PRODUCTS.smartTv,
    SHARED_TECH_PRODUCTS.zenbook,
    SHARED_TECH_PRODUCTS.pixelpro,
    { name: 'BoomBox Bluetooth Speaker', brand: 'SoundCore', price: 3499, mrp: 4999, type: 'Speaker', color: 'Grey', tags: ['speaker', 'party', 'bass'], image: '/images/products/boombox-bluetooth-speaker.jpg' },
    { name: 'FitTrack Smart Watch', brand: 'PulseFit', price: 5999, mrp: 8999, type: 'Smartwatch', color: 'Black', tags: ['watch', 'fitness', 'health'], image: '/images/products/demo-fitness-smartwatch.jpg' },
    SHARED_TECH_PRODUCTS.rapidPowerBank,
    SHARED_TECH_PRODUCTS.monitor,
    { name: 'AirCool Tower Fan', brand: 'BreezeMax', price: 4299, mrp: 5999, type: 'Fan', color: 'White', tags: ['cooling', 'summer', 'appliance'], image: '/images/products/aircool-tower-fan.jpg' },
    { name: 'SnapShot Instant Camera', brand: 'Lumo', price: 8999, mrp: 10999, type: 'Camera', color: 'Pink', tags: ['camera', 'instant', 'photo'], image: '/images/products/snapshot-instant-camera.jpg' },
  ],
  Fashion: [
    { name: "Men's Slim Fit Denim Jacket", brand: 'UrbanEdge', price: 2199, mrp: 3499, type: 'Jacket', color: 'Blue', size: 'M', gender: 'men', tags: ['denim', 'jacket', 'casual'], image: '/images/products/mens-slim-fit-denim-jacket.jpg' },
    { name: "Women's Floral Summer Dress", brand: 'Bloomwear', price: 1799, mrp: 2999, type: 'Dress', color: 'Yellow', size: 'S', gender: 'women', tags: ['dress', 'summer', 'floral'], image: '/images/products/womens-floral-summer-dress.jpg' },
    { name: 'Classic White Sneakers', brand: 'StreetStep', price: 2699, mrp: 3999, type: 'Sneakers', color: 'White', size: '9', gender: 'unisex', tags: ['shoes', 'sneakers', 'casual'], image: '/images/products/classic-white-sneakers.jpg' },
    { name: "Men's Formal Oxford Shirt", brand: 'UrbanEdge', price: 1499, mrp: 2299, type: 'Shirt', color: 'White', size: 'L', gender: 'men', tags: ['formal', 'shirt', 'office'], image: '/images/products/mens-formal-oxford-shirt.jpg' },
    { name: "Women's Leather Handbag", brand: 'LuxeCarry', price: 3499, mrp: 5499, type: 'Handbag', color: 'Tan', gender: 'women', tags: ['bag', 'leather', 'accessory'], image: '/images/products/womens-leather-handbag.jpg' },
    { name: 'Unisex Aviator Sunglasses', brand: 'ShadeCo', price: 999, mrp: 1799, type: 'Sunglasses', color: 'Brown', gender: 'unisex', tags: ['sunglasses', 'summer', 'uv'], image: '/images/products/unisex-aviator-sunglasses.jpg' },
    { name: "Men's Chino Trousers", brand: 'UrbanEdge', price: 1699, mrp: 2499, type: 'Trousers', color: 'Beige', size: '32', gender: 'men', tags: ['trousers', 'chinos', 'casual'], image: '/images/products/mens-chino-trousers.jpg' },
    { name: "Women's Cotton Kurti", brand: 'Ethnika', price: 1299, mrp: 1999, type: 'Kurti', color: 'Navy Blue', size: 'M', gender: 'women', tags: ['kurti', 'ethnic', 'cotton'], image: '/images/products/womens-cotton-kurti.jpg' },
    { name: 'Wool Blend Winter Scarf', brand: 'CozyKnit', price: 799, mrp: 1299, type: 'Scarf', color: 'Maroon', gender: 'unisex', tags: ['scarf', 'winter', 'wool'], image: '/images/products/wool-blend-winter-scarf.jpg' },
    { name: 'Sports Running T-Shirt', brand: 'StreetStep', price: 899, mrp: 1499, type: 'T-Shirt', color: 'Black', size: 'M', gender: 'men', tags: ['tshirt', 'running', 'active'], image: '/images/products/sports-running-tshirt.jpg' },
  ],
  'Home & Kitchen': [
    { name: 'Nordic 3-Seater Sofa', brand: 'HomeCraft', price: 24999, mrp: 32999, type: 'Sofa', color: 'Grey', tags: ['sofa', 'furniture', 'living'], image: '/images/products/nordic-3-seater-sofa.jpg' },
    { name: 'Ceramic Dinner Set (18 pcs)', brand: 'TableElegance', price: 3299, mrp: 4999, type: 'Dinnerware', color: 'White', tags: ['dinner set', 'kitchen', 'ceramic'], image: '/images/products/ceramic-dinner-set-18-pcs.jpg' },
    { name: 'Stainless Steel Cookware Set', brand: 'ChefPro', price: 4499, mrp: 6999, type: 'Cookware', color: 'Silver', tags: ['cookware', 'kitchen', 'steel'], image: '/images/products/stainless-steel-cookware-set.jpg' },
    { name: 'Memory Foam Mattress Queen', brand: 'DreamRest', price: 15999, mrp: 21999, type: 'Mattress', color: 'White', tags: ['mattress', 'bedroom', 'comfort'], image: '/images/products/memory-foam-mattress-queen.jpg' },
    { name: 'Aroma Diffuser & Humidifier', brand: 'CalmHome', price: 1899, mrp: 2999, type: 'Diffuser', color: 'White', tags: ['aroma', 'decor', 'wellness'], image: '/images/products/aroma-diffuser-humidifier.jpg' },
    { name: 'Oak Wooden Coffee Table', brand: 'HomeCraft', price: 6999, mrp: 9999, type: 'Table', color: 'Brown', tags: ['table', 'furniture', 'living'], image: '/images/products/oak-wooden-coffee-table.jpg' },
    { name: 'Smart LED Floor Lamp', brand: 'GlowSphere', price: 2999, mrp: 4499, type: 'Lamp', color: 'Black', tags: ['lamp', 'lighting', 'smart'], image: '/images/products/smart-led-floor-lamp.jpg' },
    { name: 'Non-Stick Frying Pan 28cm', brand: 'ChefPro', price: 1299, mrp: 1999, type: 'Pan', color: 'Black', tags: ['pan', 'kitchen', 'cooking'], image: '/images/products/non-stick-frying-pan-28cm.jpg' },
    { name: 'Cotton King Bedsheet Set', brand: 'DreamRest', price: 1499, mrp: 2499, type: 'Bedsheet', color: 'Blue', tags: ['bedsheet', 'bedroom', 'cotton'], image: '/images/products/cotton-king-bedsheet-set.jpg' },
    { name: 'Air Purifier for Home', brand: 'PureAir', price: 8999, mrp: 12999, type: 'Air Purifier', color: 'White', tags: ['purifier', 'air', 'health'], image: '/images/products/air-purifier-for-home.jpg' },
  ],
  'Sports & Fitness': [
    { name: 'Running Shoes Pro Grip', brand: 'SportZone', price: 3499, mrp: 5299, type: 'Running Shoes', color: 'Blue', size: '9', tags: ['running', 'shoes', 'sport'], image: '/images/products/running-shoes-pro-grip.jpg' },
    { name: 'Professional Yoga Mat 6mm', brand: 'ZenFlow', price: 1199, mrp: 1999, type: 'Yoga Mat', color: 'Purple', tags: ['yoga', 'fitness', 'mat'], image: '/images/products/professional-yoga-mat-6mm.jpg' },
    { name: 'Adjustable Dumbbell Set 20kg', brand: 'IronCore', price: 4999, mrp: 7499, type: 'Dumbbell', color: 'Black', tags: ['dumbbell', 'gym', 'strength'], image: '/images/products/adjustable-dumbbell-set-20kg.jpg' },
    { name: 'Carbon Road Bicycle', brand: 'Velocity', price: 27999, mrp: 35999, type: 'Bicycle', color: 'Red', tags: ['cycle', 'bicycle', 'outdoor'], image: '/images/products/carbon-road-bicycle.jpg' },
    { name: 'Cricket Bat English Willow', brand: 'WicketPro', price: 5999, mrp: 8999, type: 'Bat', color: 'Beige', tags: ['cricket', 'bat', 'sport'], image: '/images/products/cricket-bat-english-willow.jpg' },
    { name: 'Gym Duffel Bag 45L', brand: 'SportZone', price: 1599, mrp: 2499, type: 'Bag', color: 'Black', tags: ['bag', 'gym', 'travel'], image: '/images/products/gym-duffel-bag-45l.jpg' },
    { name: 'Badminton Racket Combo', brand: 'SmashKing', price: 2299, mrp: 3499, type: 'Racket', color: 'Orange', tags: ['badminton', 'racket', 'sport'], image: '/images/products/badminton-racket-combo.jpg' },
    { name: 'Whey Protein 1kg Chocolate', brand: 'PureFuel', price: 2799, mrp: 3999, type: 'Supplement', color: 'Black', tags: ['protein', 'nutrition', 'gym'], image: '/images/products/whey-protein-1kg-chocolate.jpg' },
    { name: 'Football Match Ball Size 5', brand: 'GoalMaster', price: 999, mrp: 1699, type: 'Football', color: 'White', tags: ['football', 'ball', 'outdoor'], image: '/images/products/football-match-ball-size-5.jpg' },
    { name: 'Smart Fitness Resistance Bands', brand: 'ZenFlow', price: 899, mrp: 1499, type: 'Bands', color: 'Multi', tags: ['bands', 'home workout', 'fitness'], image: '/images/products/smart-fitness-resistance-bands.jpg' },
  ],
  'Beauty & Personal Care': [
    { name: 'Vitamin C Face Serum 30ml', brand: 'GlowUp', price: 899, mrp: 1499, type: 'Serum', color: 'Orange', tags: ['serum', 'skincare', 'vitamin'], image: '/images/products/vitamin-c-face-serum-30ml.jpg' },
    { name: 'Matte Liquid Lipstick Set', brand: 'VelvetLips', price: 1299, mrp: 1999, type: 'Lipstick', color: 'Red', tags: ['lipstick', 'makeup', 'matte'], image: '/images/products/matte-liquid-lipstick-set.jpg' },
    { name: 'Argan Oil Hair Shampoo 400ml', brand: 'SilkStrand', price: 649, mrp: 999, type: 'Shampoo', color: 'Gold', tags: ['shampoo', 'hair', 'argan'], image: '/images/products/argan-oil-hair-shampoo-400ml.jpg' },
    { name: 'Luxury Perfume Eau de Parfum', brand: 'AuraScents', price: 3499, mrp: 5499, type: 'Perfume', color: 'Amber', tags: ['perfume', 'fragrance', 'luxury'], image: '/images/products/luxury-perfume-eau-de-parfum.jpg' },
    { name: 'Hydrating Day Cream SPF 30', brand: 'GlowUp', price: 1099, mrp: 1799, type: 'Moisturiser', color: 'White', tags: ['cream', 'spf', 'skincare'], image: '/images/products/hydrating-day-cream-spf30.jpg' },
    { name: 'Electric Hair Straightener', brand: 'StylePro', price: 2199, mrp: 3499, type: 'Straightener', color: 'Gold', tags: ['hair', 'styling', 'appliance'], image: '/images/products/electric-hair-straightener.jpg' },
    { name: 'Beard Grooming Kit', brand: 'SharpMan', price: 1499, mrp: 2499, type: 'Grooming Kit', color: 'Black', tags: ['beard', 'grooming', 'men'], image: '/images/products/beard-grooming-kit.jpg' },
    { name: 'Nail Polish Combo Pack', brand: 'VelvetLips', price: 499, mrp: 899, type: 'Nail Polish', color: 'Multi', tags: ['nails', 'polish', 'makeup'], image: '/images/products/nail-polish-combo-pack.jpg' },
    { name: 'Aloe Vera Body Lotion 500ml', brand: 'GentleSkin', price: 549, mrp: 899, type: 'Lotion', color: 'Green', tags: ['lotion', 'body', 'aloe'], image: '/images/products/aloe-vera-body-lotion-500ml.jpg' },
    { name: 'Professional Makeup Brush Set', brand: 'VelvetLips', price: 1799, mrp: 2999, type: 'Brush Set', color: 'Rose', tags: ['makeup', 'brushes', 'beauty'], image: '/images/products/professional-makeup-brush-set.jpg' },
  ],
};

export const CATEGORY_PRODUCTS = {
  Fashion: CATALOG.Fashion.slice(0, 6),
  'Home & Kitchen': CATALOG['Home & Kitchen'].slice(0, 6),
  'Sports & Fitness': CATALOG['Sports & Fitness'].slice(0, 6),
  'Beauty & Personal Care': CATALOG['Beauty & Personal Care'].slice(0, 6),
};

export const ALL_CATALOG_PRODUCTS = [
  ...DEMO_PRODUCTS,
  ...Object.values(CATALOG).flat(),
];

export const PRODUCT_SPEC_BY_NAME = Object.fromEntries(
  ALL_CATALOG_PRODUCTS.map((item) => [item.name, item])
);
