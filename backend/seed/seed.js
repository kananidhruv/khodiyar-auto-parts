import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';

dotenv.config();

const slugify = (text) =>
  text.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

const categoriesData = [
  { name: 'Rubber Parts', description: 'Quality rubber parts for bikes and scooters.' },
  { name: 'Bike Accessories', description: 'Useful accessories for motorcycles.' },
  { name: 'Scooter Accessories', description: 'Accessories for scooters and scooties.' },
  { name: 'Engine Parts', description: 'Essential engine spares and components.' },
  { name: 'Electrical Parts', description: 'Electrical spares and lighting products.' },
  { name: 'Brake Parts', description: 'Reliable braking components for safety.' },
  { name: 'Clutch Parts', description: 'Clutch plates and related components.' },
  { name: 'Cable Parts', description: 'Control cables for smooth operation.' },
];

// Simple placeholder images (editable). These are sample placeholders, not actual product photos.
const img = (label) => `https://placehold.co/600x600/f5f5f5/1a3a5c?text=${encodeURIComponent(label)}`;

const productsData = [
  {
    name: 'Handle Grip',
    category: 'Bike Accessories',
    sku: 'KAP-ACC-001',
    hsnCode: '8714',
    price: 149,
    mrp: 199,
    stock: 50,
    image: img('Handle+Grip'),
    compatibleModels: ['Universal', 'Hero Splendor', 'Bajaj Pulsar', 'Honda Shine'],
    description: 'Comfortable anti-slip handle grip set for motorcycles. Durable rubber compound for long life and better control. Sample product - edit details as needed.',
    isFeatured: true,
  },
  {
    name: 'Side Mirror',
    category: 'Bike Accessories',
    sku: 'KAP-ACC-002',
    hsnCode: '8714',
    price: 299,
    mrp: 399,
    stock: 40,
    image: img('Side+Mirror'),
    compatibleModels: ['Universal', 'Honda Activa', 'TVS Jupiter', 'Hero Splendor'],
    description: 'Clear view side mirror with sturdy stem. Adjustable angle for safer riding. Sold as a single piece. Sample product - edit details as needed.',
    isFeatured: true,
  },
  {
    name: 'Footrest Rubber',
    category: 'Rubber Parts',
    sku: 'KAP-RUB-001',
    hsnCode: '4016',
    price: 79,
    mrp: 99,
    stock: 100,
    image: img('Footrest+Rubber'),
    compatibleModels: ['Hero Splendor', 'Honda CD 110', 'Bajaj Platina'],
    description: 'Durable footrest rubber for rider comfort and grip. Easy to fit on standard footrests. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Kick Rubber',
    category: 'Rubber Parts',
    sku: 'KAP-RUB-002',
    hsnCode: '4016',
    price: 49,
    mrp: 70,
    stock: 120,
    image: img('Kick+Rubber'),
    compatibleModels: ['Universal', 'Hero Splendor', 'Bajaj CT 100', 'TVS Sport'],
    description: 'Anti-slip kick rubber for comfortable kick starting. Made from quality rubber for long wear. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Gear Lever Rubber',
    category: 'Rubber Parts',
    sku: 'KAP-RUB-003',
    hsnCode: '4016',
    price: 39,
    mrp: 60,
    stock: 150,
    image: img('Gear+Lever+Rubber'),
    compatibleModels: ['Universal', 'Hero HF Deluxe', 'Honda Shine', 'Bajaj Pulsar'],
    description: 'Gear lever rubber cover for better grip and shifting comfort. Universal fit for most motorcycles. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Hub Rubber',
    category: 'Rubber Parts',
    sku: 'KAP-RUB-004',
    hsnCode: '4016',
    price: 129,
    mrp: 160,
    stock: 80,
    image: img('Hub+Rubber'),
    compatibleModels: ['Hero Splendor', 'Honda Shine', 'Bajaj Platina'],
    description: 'Rear wheel hub rubber coupling (damper) set. Helps reduce vibration and protects the drivetrain. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Scooter Foot Mat',
    category: 'Scooter Accessories',
    sku: 'KAP-SCO-001',
    hsnCode: '4016',
    price: 249,
    mrp: 349,
    stock: 60,
    image: img('Scooter+Foot+Mat'),
    compatibleModels: ['Honda Activa', 'TVS Jupiter', 'Suzuki Access', 'TVS Ntorq'],
    description: 'Premium scooter foot mat with anti-skid design. Protects floorboard and adds style. Sample product - edit details as needed.',
    isFeatured: true,
  },
  {
    name: 'LED Headlight',
    category: 'Electrical Parts',
    sku: 'KAP-ELE-001',
    hsnCode: '8512',
    price: 599,
    mrp: 799,
    stock: 35,
    image: img('LED+Headlight'),
    compatibleModels: ['Universal', 'Hero Splendor', 'Bajaj Pulsar', 'Honda CB Shine'],
    description: 'Bright LED headlight bulb for improved night visibility. Low power consumption and long life. Sample product - edit details as needed.',
    isFeatured: true,
  },
  {
    name: 'LED Indicator',
    category: 'Electrical Parts',
    sku: 'KAP-ELE-002',
    hsnCode: '8512',
    price: 199,
    mrp: 280,
    stock: 70,
    image: img('LED+Indicator'),
    compatibleModels: ['Universal', 'Honda Activa', 'TVS Apache', 'Yamaha FZ'],
    description: 'Set of LED indicator lights with bright amber glow. Stylish and durable. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Mobile Holder',
    category: 'Bike Accessories',
    sku: 'KAP-ACC-003',
    hsnCode: '8714',
    price: 349,
    mrp: 499,
    stock: 45,
    image: img('Mobile+Holder'),
    compatibleModels: ['Universal', 'All Bikes', 'All Scooters'],
    description: 'Sturdy mobile phone holder for handlebar mounting. Secure grip and adjustable viewing angle. Sample product - edit details as needed.',
    isFeatured: true,
  },
  {
    name: 'Brake Shoe',
    category: 'Brake Parts',
    sku: 'KAP-BRK-001',
    hsnCode: '8714',
    price: 220,
    mrp: 280,
    stock: 60,
    image: img('Brake+Shoe'),
    compatibleModels: ['Hero Splendor', 'Honda Activa', 'TVS Jupiter', 'Bajaj Platina'],
    description: 'Reliable drum brake shoe set for consistent braking performance. Check model compatibility before ordering. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Disc Brake Pad',
    category: 'Brake Parts',
    sku: 'KAP-BRK-002',
    hsnCode: '8714',
    price: 320,
    mrp: 420,
    stock: 55,
    image: img('Disc+Brake+Pad'),
    compatibleModels: ['Honda Activa 125', 'TVS Apache', 'Bajaj Pulsar', 'Yamaha FZ'],
    description: 'High-quality disc brake pad set for strong and smooth braking. Low noise compound. Sample product - edit details as needed.',
    isFeatured: true,
  },
  {
    name: 'Clutch Plate',
    category: 'Clutch Parts',
    sku: 'KAP-CLU-001',
    hsnCode: '8714',
    price: 450,
    mrp: 550,
    stock: 30,
    image: img('Clutch+Plate'),
    compatibleModels: ['Hero Splendor', 'Bajaj Platina', 'Honda Dream Yuga'],
    description: 'Durable clutch plate set for smooth gear shifting and power transfer. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Spark Plug',
    category: 'Engine Parts',
    sku: 'KAP-ENG-001',
    hsnCode: '8511',
    price: 120,
    mrp: 160,
    stock: 100,
    image: img('Spark+Plug'),
    compatibleModels: ['Universal', 'Hero Splendor', 'Honda Shine', 'Bajaj Pulsar'],
    description: 'Quality spark plug for reliable ignition and better fuel efficiency. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Accelerator Cable',
    category: 'Cable Parts',
    sku: 'KAP-CAB-001',
    hsnCode: '8714',
    price: 150,
    mrp: 200,
    stock: 65,
    image: img('Accelerator+Cable'),
    compatibleModels: ['Honda Activa', 'TVS Jupiter', 'Hero Maestro'],
    description: 'Smooth accelerator (throttle) cable for responsive control. Inner wire with durable outer casing. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Clutch Cable',
    category: 'Cable Parts',
    sku: 'KAP-CAB-002',
    hsnCode: '8714',
    price: 140,
    mrp: 190,
    stock: 65,
    image: img('Clutch+Cable'),
    compatibleModels: ['Hero Splendor', 'Bajaj Pulsar', 'Honda Shine', 'TVS Apache'],
    description: 'Heavy-duty clutch cable for smooth clutch operation. Long-lasting and easy to install. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Air Filter',
    category: 'Engine Parts',
    sku: 'KAP-ENG-002',
    hsnCode: '8421',
    price: 180,
    mrp: 240,
    stock: 75,
    image: img('Air+Filter'),
    compatibleModels: ['Honda Activa', 'Hero Splendor', 'TVS Jupiter'],
    description: 'High-quality air filter for clean airflow and better engine performance. Replace periodically for best results. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Chain Sprocket Kit',
    category: 'Engine Parts',
    sku: 'KAP-ENG-003',
    hsnCode: '8714',
    price: 950,
    mrp: 1200,
    stock: 25,
    image: img('Chain+Sprocket+Kit'),
    compatibleModels: ['Hero Splendor', 'Bajaj Pulsar 150', 'Honda CB Shine'],
    description: 'Complete chain and sprocket kit for smooth power transmission. Includes chain and front/rear sprockets. Sample product - edit details as needed.',
    isFeatured: true,
  },
  {
    name: 'Bike Horn',
    category: 'Electrical Parts',
    sku: 'KAP-ELE-003',
    hsnCode: '8512',
    price: 260,
    mrp: 350,
    stock: 50,
    image: img('Bike+Horn'),
    compatibleModels: ['Universal', 'All Bikes', 'All Scooters'],
    description: 'Loud and clear bike horn for road safety. Easy to install with standard connectors. Sample product - edit details as needed.',
    isFeatured: false,
  },
  {
    name: 'Oil Seal',
    category: 'Engine Parts',
    sku: 'KAP-ENG-004',
    hsnCode: '4016',
    price: 90,
    mrp: 130,
    stock: 90,
    image: img('Oil+Seal'),
    compatibleModels: ['Hero Splendor', 'Honda Activa', 'Bajaj Pulsar', 'TVS Jupiter'],
    description: 'Engine oil seal to prevent leakage and protect engine components. Check size compatibility before ordering. Sample product - edit details as needed.',
    isFeatured: false,
  },
];

const seed = async () => {
  try {
    await connectDB();

    console.log('Clearing existing data...');
    await Promise.all([
      Payment.deleteMany({}),
      Order.deleteMany({}),
      Product.deleteMany({}),
      Category.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('Creating users...');
    const admin = await User.create({
      name: 'Admin',
      email: 'admin@khodiyar.com',
      phone: '9998861736',
      password: 'admin123',
      role: 'admin',
      addresses: [],
    });

    const customer = await User.create({
      name: 'Demo Customer',
      email: 'customer@khodiyar.com',
      phone: '9123456780',
      password: 'customer123',
      role: 'customer',
      addresses: [
        {
          label: 'Home',
          fullName: 'Demo Customer',
          phone: '9123456780',
          email: 'customer@khodiyar.com',
          line1: '123, Sample Street, Near Bus Stand',
          line2: '',
          city: 'Rajkot',
          state: 'Gujarat',
          pincode: '360001',
          isDefault: true,
        },
      ],
    });

    console.log('Creating categories...');
    const categoryDocs = {};
    for (const cat of categoriesData) {
      const doc = await Category.create({
        ...cat,
        slug: slugify(cat.name),
        image: img(cat.name.replace(/ /g, '+')),
        isActive: true,
      });
      categoryDocs[cat.name] = doc;
    }

    console.log('Creating products...');
    for (const p of productsData) {
      const cat = categoryDocs[p.category];
      if (!cat) {
        console.warn(`Category not found for product ${p.name}: ${p.category}`);
        continue;
      }
      await Product.create({
        name: p.name,
        slug: slugify(p.name),
        description: p.description,
        category: cat._id,
        categoryName: cat.name,
        sku: p.sku,
        hsnCode: p.hsnCode,
        price: p.price,
        mrp: p.mrp,
        stock: p.stock,
        image: p.image,
        compatibleModels: p.compatibleModels,
        brand: 'Khodiyar / Universal',
        isFeatured: p.isFeatured,
        isActive: true,
      });
    }

    console.log('Seed completed successfully.');
    console.log('-----------------------------------');
    console.log('Admin login:    admin@khodiyar.com / admin123');
    console.log('Customer login: customer@khodiyar.com / customer123');
    console.log(`Categories: ${await Category.countDocuments()}`);
    console.log(`Products:   ${await Product.countDocuments()}`);
    console.log('-----------------------------------');
    console.log('NOTE: All products are SAMPLE data with placeholder images and editable prices.');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seed();
