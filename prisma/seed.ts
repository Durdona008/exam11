// prisma/seed.ts
import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
<<<<<<< HEAD
import { Prisma } from '@prisma/client';
=======
>>>>>>> 222bc97e7bc487948ae84d7d6c60ad0d0cb6a0df

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  const saltRounds = 12;

<<<<<<< HEAD
  // ─── Users ──────────────────────────────────────────────────────────────────
=======
  // Create Admin User
>>>>>>> 222bc97e7bc487948ae84d7d6c60ad0d0cb6a0df
  const adminPassword = await bcrypt.hash('Admin@123456', saltRounds);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      username: 'admin',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: Role.ADMIN,
      isActive: true,
      isVerified: true,
    },
  });

<<<<<<< HEAD
=======
  // Create Regular User
>>>>>>> 222bc97e7bc487948ae84d7d6c60ad0d0cb6a0df
  const userPassword = await bcrypt.hash('User@123456', saltRounds);
  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      username: 'johndoe',
      password: userPassword,
      firstName: 'John',
      lastName: 'Doe',
      role: Role.USER,
      isActive: true,
      isVerified: true,
    },
  });

<<<<<<< HEAD
  // ─── Categories ──────────────────────────────────────────────────────────────
  const categoriesData = [
    { name: 'Electronics', image: 'https://example.com/images/electronics.png' },
    { name: 'Clothing', image: 'https://example.com/images/clothing.png' },
    { name: 'Books', image: 'https://example.com/images/books.png' },
    { name: 'Home & Garden', image: 'https://example.com/images/home.png' },
    { name: 'Sports', image: 'https://example.com/images/sports.png' },
  ];

  const categories: Record<string, string> = {};

  for (const cat of categoriesData) {
    const c = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    categories[cat.name] = c.id;
  }

  // ─── Products ────────────────────────────────────────────────────────────────
  const productsData = [
    // Electronics
    {
      name: 'iPhone 15 Pro',
      description: 'Apple iPhone 15 Pro with A17 Pro chip and titanium design.',
      price: new Prisma.Decimal('999.99'),
      image: 'https://example.com/images/iphone15.png',
      isAvailable: true,
      categoryId: categories['Electronics'],
    },
    {
      name: 'Samsung Galaxy S24 Ultra',
      description: 'Samsung flagship with built-in S Pen and 200MP camera.',
      price: new Prisma.Decimal('1199.99'),
      image: 'https://example.com/images/s24.png',
      isAvailable: true,
      categoryId: categories['Electronics'],
    },
    {
      name: 'MacBook Pro 16"',
      description: 'Apple MacBook Pro with M3 Max chip.',
      price: new Prisma.Decimal('2499.00'),
      image: 'https://example.com/images/macbook.png',
      isAvailable: true,
      categoryId: categories['Electronics'],
    },
    // Clothing
    {
      name: 'Classic White T-Shirt',
      description: '100% cotton unisex classic fit T-shirt.',
      price: new Prisma.Decimal('19.99'),
      image: 'https://example.com/images/tshirt.png',
      isAvailable: true,
      categoryId: categories['Clothing'],
    },
    {
      name: 'Slim Fit Jeans',
      description: 'Comfortable stretch denim slim fit jeans.',
      price: new Prisma.Decimal('49.99'),
      image: 'https://example.com/images/jeans.png',
      isAvailable: true,
      categoryId: categories['Clothing'],
    },
    // Books
    {
      name: 'Clean Code',
      description: 'A Handbook of Agile Software Craftsmanship by Robert C. Martin.',
      price: new Prisma.Decimal('34.99'),
      image: 'https://example.com/images/cleancode.png',
      isAvailable: true,
      categoryId: categories['Books'],
    },
    {
      name: 'The Pragmatic Programmer',
      description: 'From Journeyman to Master — 20th Anniversary Edition.',
      price: new Prisma.Decimal('39.99'),
      image: 'https://example.com/images/pragmatic.png',
      isAvailable: false,
      categoryId: categories['Books'],
    },
    // Sports
    {
      name: 'Yoga Mat',
      description: 'Non-slip 6mm thick eco-friendly yoga mat.',
      price: new Prisma.Decimal('29.99'),
      image: 'https://example.com/images/yogamat.png',
      isAvailable: true,
      categoryId: categories['Sports'],
    },
  ];

  let productCount = 0;
  for (const product of productsData) {
    const existing = await prisma.product.findFirst({
      where: { name: product.name },
    });
    if (!existing) {
      await prisma.product.create({ data: product });
      productCount++;
    }
  }

  console.log('✅ Seed completed!');
  console.log(`👤 Admin: ${admin.email}`);
  console.log(`👤 User:  ${user.email}`);
  console.log(`📦 Categories: ${categoriesData.length}`);
  console.log(`🛍️  Products created: ${productCount}`);
=======
  console.log('✅ Seed completed!');
  console.log({ admin, user });
>>>>>>> 222bc97e7bc487948ae84d7d6c60ad0d0cb6a0df
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
