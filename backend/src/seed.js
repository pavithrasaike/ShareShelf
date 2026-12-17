/**
 * Demo data seed. Creates fictional users, listings and borrow requests.
 * Run with: npm run seed
 *
 * Demo credentials (for local/demo use only, never use in production):
 *   Admin:  admin@shareshelf.demo  / Admin@12345
 *   Users:  asha@shareshelf.demo, ravi@shareshelf.demo, meera@shareshelf.demo,
 *           arjun@shareshelf.demo  / Demo@12345
 *
 * The seed refuses to run if an admin already exists, so it never overwrites real data.
 */
import './config/env.js';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Item from './models/Item.js';
import BorrowRequest from './models/BorrowRequest.js';

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days) => new Date(Date.now() + days * DAY);

const seedUsers = [
  { name: 'ShareShelf Admin', email: 'admin@shareshelf.demo', password: 'Admin@12345', city: 'Coimbatore', area: 'Race Course', role: 'admin' },
  { name: 'Asha Menon', email: 'asha@shareshelf.demo', password: 'Demo@12345', city: 'Coimbatore', area: 'Saibaba Colony' },
  { name: 'Ravi Kumar', email: 'ravi@shareshelf.demo', password: 'Demo@12345', city: 'Coimbatore', area: 'RS Puram' },
  { name: 'Meera Iyer', email: 'meera@shareshelf.demo', password: 'Demo@12345', city: 'Tiruppur', area: 'Kangeyam Road' },
  { name: 'Arjun Nair', email: 'arjun@shareshelf.demo', password: 'Demo@12345', city: 'Erode', area: 'Perundurai Road' },
];

// owner = index into seedUsers after creation (1 = Asha, 2 = Ravi, 3 = Meera, 4 = Arjun)
const seedItems = [
  { owner: 1, title: 'Casio fx-991EX Scientific Calculator', description: 'Classic engineering calculator, works perfectly. Handy for exams and project work.', category: 'Electronics', condition: 'Like New', maxBorrowDays: 30, area: 'Saibaba Colony' },
  { owner: 1, title: 'Engineering Mathematics Textbook (B.S. Grewal)', description: 'Well-maintained textbook with minimal highlighting. Useful for semester revision.', category: 'Books & Education', condition: 'Good', maxBorrowDays: 21, area: 'Saibaba Colony' },
  { owner: 1, title: 'Acoustic Guitar with Soft Case', description: 'Beginner-friendly acoustic guitar, recently restrung. Includes a padded gig bag.', category: 'Musical Instruments', condition: 'Good', maxBorrowDays: 14, area: 'Saibaba Colony' },
  { owner: 2, title: 'Cordless Power Drill with Bit Set', description: '18V cordless drill with a 40-piece bit set. Great for weekend shelf-mounting jobs.', category: 'Tools & Equipment', condition: 'Like New', maxBorrowDays: 7, area: 'RS Puram' },
  { owner: 2, title: 'Extension Ladder 16ft', description: 'Aluminium extension ladder, rated for home use. Please handle with care.', category: 'Tools & Equipment', condition: 'Good', maxBorrowDays: 5, area: 'RS Puram' },
  { owner: 2, title: 'Mirrorless Camera Kit with 18-55mm Lens', description: 'Entry-level mirrorless camera with kit lens and two batteries. Ideal for trips and events.', category: 'Electronics', condition: 'Like New', maxBorrowDays: 3, area: 'RS Puram' },
  { owner: 3, title: 'Full-Size Tennis Racket Pair', description: 'Two intermediate rackets with covers. Good for doubles practice on weekends.', category: 'Sports & Fitness', condition: 'Good', maxBorrowDays: 14, area: 'Kangeyam Road' },
  { owner: 3, title: 'Yoga Mat with Two Blocks', description: 'Non-slip 6mm yoga mat and two cork blocks. Hardly used, very clean.', category: 'Sports & Fitness', condition: 'Like New', maxBorrowDays: 14, area: 'Kangeyam Road' },
  { owner: 3, title: 'Stand Mixer 5-Litre', description: 'Powerful stand mixer with dough hook and whisk attachments. Perfect for baking days.', category: 'Home & Kitchen', condition: 'Good', maxBorrowDays: 7, area: 'Kangeyam Road' },
  { owner: 3, title: 'Portable Projector for Movie Nights', description: 'Compact projector with HDMI input. Works well in a dim room; bring your own cable.', category: 'Electronics', condition: 'Good', maxBorrowDays: 4, area: 'Kangeyam Road' },
  { owner: 4, title: 'Pressure Cooker 5-Litre', description: 'Stainless steel pressure cooker with gasket and spare whistle. Great for big family meals.', category: 'Home & Kitchen', condition: 'Like New', maxBorrowDays: 10, area: 'Perundurai Road' },
  { owner: 4, title: 'Garden Pruning Shears Set', description: 'Set of three pruning shears in different sizes. Sharpened recently.', category: 'Gardening', condition: 'Good', maxBorrowDays: 14, area: 'Perundurai Road' },
  { owner: 4, title: 'Electric Lawn Mower', description: 'Corded electric mower for small lawns. Works reliably but the blade needs replacing soon.', category: 'Gardening', condition: 'Fair', maxBorrowDays: 3, area: 'Perundurai Road' },
];

const run = async () => {
  await connectDB();

  if (await User.exists({ role: 'admin' })) {
    console.log('Demo data already exists (an admin account is present). Nothing was changed.');
    return;
  }

  const users = [];
  for (const data of seedUsers) {
    // create() runs the password hashing hook; insertMany() would skip it.
    users.push(await User.create({ ...data, phone: '', profileImage: { url: '', publicId: '' } }));
  }

  const items = await Item.insertMany(
    seedItems.map(({ owner, ...item }) => ({ ...item, owner: users[owner]._id, city: users[owner].city, images: [] }))
  );

  const calculator = items[0];
  const drill = items[3];
  const ladder = items[4];
  const cooker = items[10];
  const [, asha, ravi, meera, arjun] = users;

  await BorrowRequest.insertMany([
    {
      item: drill._id, borrower: arjun._id, owner: ravi._id,
      startDate: daysFromNow(3), returnDate: daysFromNow(5),
      message: 'Need it for mounting a few shelves this weekend.', status: 'Pending',
    },
    {
      item: calculator._id, borrower: meera._id, owner: asha._id,
      startDate: daysFromNow(4), returnDate: daysFromNow(8),
      message: 'Preparing for a semester exam.', status: 'Pending',
    },
    {
      item: ladder._id, borrower: asha._id, owner: ravi._id,
      startDate: daysFromNow(10), returnDate: daysFromNow(12),
      message: 'Cleaning gutters at home.', status: 'Approved', respondedAt: new Date(),
    },
    {
      item: cooker._id, borrower: meera._id, owner: arjun._id,
      startDate: daysFromNow(-20), returnDate: daysFromNow(-14),
      message: 'Family function lunch.', status: 'Returned', respondedAt: daysFromNow(-21), returnedAt: daysFromNow(-14),
    },
  ]);

  console.log(`Seeded ${users.length} users, ${items.length} listings and 4 borrow requests.`);
  console.log('Admin: admin@shareshelf.demo / Admin@12345');
  console.log('Users: asha|ravi|meera|arjun@shareshelf.demo / Demo@12345');
};

run()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
