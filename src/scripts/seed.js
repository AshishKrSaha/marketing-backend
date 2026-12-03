// Creates the first admin account and starter content. Safe to run more than once:
// existing records (matched by email / slug) are left alone.
import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Design } from '../models/Design.js';
import { Service } from '../models/Service.js';
import { Project } from '../models/Project.js';
import { Post } from '../models/Post.js';
import { Settings } from '../models/Settings.js';
import { slugify } from '../utils/crud.js';

async function upsertBySlug(Model, docs, slugField) {
  const out = {};
  for (const doc of docs) {
    const slug = slugify(doc[slugField]);
    out[slug] = await Model.findOneAndUpdate(
      { slug },
      { $setOnInsert: { ...doc, slug } },
      { upsert: true, new: true, runValidators: true }
    );
  }
  return out;
}

export async function seed() {
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  if (!(await User.exists({ email }))) {
    await User.create({
      name: process.env.SEED_ADMIN_NAME || 'Studio Admin',
      email,
      password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!',
      role: 'admin',
      interest: 'it',
    });
    console.log(`Created admin ${email}`);
  }

  const cats = await upsertBySlug(
    Category,
    [
      { name: 'Candles', section: 'crafts', description: 'Hand-poured soy and beeswax candles.' },
      { name: 'Shoes', section: 'crafts', description: 'Hand-painted and hand-stitched footwear.' },
      { name: 'Wall hangings', section: 'crafts', description: 'Macramé and woven pieces for your walls.' },
      { name: 'Knitwear', section: 'clothes', description: 'Jumpers, scarves and hats knitted to order.' },
      { name: 'Printed tees', section: 'clothes', description: 'Small-batch screen-printed T-shirts.' },
    ],
    'name'
  );

  await upsertBySlug(
    Product,
    [
      { title: 'Beeswax pillar candle', price: 18, section: 'crafts', category: cats.candles._id, featured: true, stock: 12,
        description: 'Poured by hand from local beeswax. Burns for about 40 hours with a warm honey scent.' },
      { title: 'Lavender soy jar candle', price: 14, section: 'crafts', category: cats.candles._id, stock: 20,
        description: 'Soy wax with lavender oil in a reusable amber jar.' },
      { title: 'Hand-painted canvas sneakers', price: 65, section: 'crafts', category: cats.shoes._id, madeToOrder: true, featured: true,
        description: 'Plain canvas sneakers painted with a design you choose. Tell us your size and colours when you order.' },
      { title: 'Macramé wall hanging', price: 42, section: 'crafts', category: cats['wall-hangings']._id, stock: 4,
        description: 'Knotted cotton cord on a driftwood rod, about 60 cm long.' },
      { title: 'Aran wool jumper', price: 120, section: 'clothes', category: cats.knitwear._id, madeToOrder: true, featured: true,
        description: 'Traditional cable knit in undyed wool, knitted to your measurements.' },
      { title: 'Chunky rib scarf', price: 38, section: 'clothes', category: cats.knitwear._id, stock: 8,
        description: 'Soft merino rib knit, 180 cm long.' },
      { title: 'Studio logo tee', price: 24, section: 'clothes', category: cats['printed-tees']._id, stock: 30,
        description: 'Organic cotton tee, screen-printed by hand in two colours.' },
    ],
    'title'
  );

  await upsertBySlug(
    Design,
    [
      { title: 'Wedding table candles', section: 'crafts', category: cats.candles._id, featured: true,
        description: 'Ivory pillar candles with pressed flowers, made for a 120-guest wedding.' },
      { title: 'Football club sneakers', section: 'crafts', category: cats.shoes._id,
        description: 'Canvas sneakers painted in a local club’s colours and crest.' },
      { title: 'Nursery macramé set', section: 'crafts', category: cats['wall-hangings']._id,
        description: 'A matching set of three small hangings in soft cream cotton.' },
      { title: 'Family cable-knit jumpers', section: 'clothes', category: cats.knitwear._id, featured: true,
        description: 'Four matching Aran jumpers knitted to each person’s measurements.' },
      { title: 'Charity run tees', section: 'clothes', category: cats['printed-tees']._id,
        description: 'Fifty screen-printed tees for a 5K fundraiser.' },
    ],
    'title'
  );

  await upsertBySlug(
    Service,
    [
      { title: 'E-commerce platforms', order: 1, startingPrice: 1500,
        summary: 'Online shops with product management, carts and checkout.' },
      { title: 'MERN rescue and rebuild', order: 2, startingPrice: 800,
        summary: 'We revive stalled MongoDB, Express, React and Node projects, then optimise or rebuild them.' },
      { title: 'Payment integration', order: 3, startingPrice: 400,
        summary: 'Card and wallet payments added to your existing app.' },
      { title: 'Mini SaaS applications', order: 4, startingPrice: 2000,
        summary: 'Small subscription products with accounts, billing and an admin area.' },
      { title: 'Rule-based chatbots', order: 5, startingPrice: 500,
        summary: 'Chatbots that answer common questions and hand off to a person when needed.' },
      { title: 'Dynamic QR codes', order: 6, startingPrice: 150,
        summary: 'QR codes you can re-point later, with scan tracking.' },
      { title: 'Backup and migration', order: 7, startingPrice: 300,
        summary: 'Move your app and data to new hosting with scheduled backups.' },
      { title: 'Video editing', order: 8, startingPrice: 120,
        summary: 'Edits for product videos, tutorials and social clips.' },
      { title: 'Content writing', order: 9, startingPrice: 80,
        summary: 'Website copy, product descriptions and blog posts.' },
      { title: 'Full-stack applications', order: 10,
        summary: 'Anything else you need built, from first idea to deployment.' },
    ],
    'title'
  );

  await upsertBySlug(
    Project,
    [
      { title: 'Ticketing system', featured: true, techStack: ['Next.js', 'Node', 'MongoDB'],
        summary: 'Support ticket tracking with assignment, priorities and email updates.' },
      { title: 'Invoice system', techStack: ['React', 'Express', 'MongoDB'],
        summary: 'Create, send and track invoices with PDF export.' },
    ],
    'title'
  );

  await upsertBySlug(
    Post,
    [
      { title: 'How we pour a beeswax candle', section: 'crafts', published: true, publishedAt: new Date(),
        excerpt: 'From melting the wax to trimming the wick, one candle start to finish.',
        body: 'Every candle starts with a block of local beeswax...\n\nWrite the full story from the admin panel.' },
      { title: 'Caring for hand-knitted wool', section: 'clothes', published: true, publishedAt: new Date(),
        excerpt: 'Wash less, dry flat, and your jumper will last for years.',
        body: 'Wool cleans itself more than you might think...\n\nWrite the full guide from the admin panel.' },
    ],
    'title'
  );

  const settings = await Settings.get();
  if (!settings.contactEmail) {
    settings.set({
      contactEmail: 'hello@example.com',
      contactPhone: '+353 1 234 5678',
      advertisingIntro:
        'We promote apps and small businesses through our channel and site. Tell us about your app and we will suggest a plan.',
    });
    await settings.save();
  }

  console.log('Seed complete.');
}

// Run directly (`npm run seed`), not when imported.
if (process.argv[1]?.endsWith('seed.js')) {
  try {
    await connectDb();
    await seed();
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
