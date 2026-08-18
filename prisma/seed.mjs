import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const products = [
  {
    slug: "dashain-tika-special",
    title: "Dashain Tika Special",
    description:
      "The iconic Vermilion tika ringed in marigold — the design every Dashain needs. Printed with premium plastisol ink on 100% cotton, hand-finished in Kathmandu Valley. Made to order, ships within 48 hours.",
    category: "DASHAIN",
    price: 899,
    comparePrice: 1099,
    colors: ["Black", "White", "Deep Red"],
    sizes: ["S", "M", "L", "XL", "XXL"],
    images: ["/products/dashain-tika.svg"],
    stock: 45,
    featured: true,
  },
  {
    slug: "marigold-mala-mania",
    title: "Marigold Mala Mania",
    description:
      "Sayar ko mala — the marigold garland that marks every festival doorstep. Bold sunflower-print style art that pops on any colour. Perfect for family photos during Dashain.",
    category: "DASHAIN",
    price: 799,
    colors: ["Black", "White"],
    sizes: ["S", "M", "L", "XL"],
    images: ["/products/dashain-marigold.svg"],
    stock: 60,
    featured: false,
  },
  {
    slug: "vijaya-bajra",
    title: "Vijaya Bajra",
    description:
      "The golden vajra symbolising victory on Vijaya Dashami. A statement piece for the festival — premium metallic ink effect on heavyweight cotton. Limited festival run.",
    category: "DASHAIN",
    price: 1099,
    comparePrice: 1299,
    colors: ["Navy", "Black"],
    sizes: ["M", "L", "XL", "XXL"],
    images: ["/products/dashain-bajra.svg"],
    stock: 25,
    featured: true,
  },
  {
    slug: "lingey-ping-swing",
    title: "Lingey Ping Festival Swing",
    description:
      "The bamboo swing that towers over every small town during Dashain. Nostalgic, playful, and unmistakably Nepali. Relive the joy of the festival swing with this fun print.",
    category: "DASHAIN",
    price: 899,
    colors: ["Forest Green", "Black", "White"],
    sizes: ["S", "M", "L", "XL", "XXL"],
    images: ["/products/dashain-swing.svg"],
    stock: 38,
    featured: false,
  },
  {
    slug: "juju-tihar-diyo",
    title: "Juju Tihar Diyo",
    description:
      "The glowing clay diyo of Tihar — light over darkness. Deep blue night backdrop with a hand-drawn diyo illustration. A peaceful, elegant design for Yamari and Laxmi Puja days.",
    category: "TIHAR",
    price: 799,
    comparePrice: 999,
    colors: ["Black", "White", "Navy"],
    sizes: ["S", "M", "L", "XL"],
    images: ["/products/tihar-diyo.svg"],
    stock: 50,
    featured: true,
  },
  {
    slug: "rangoli-dream",
    title: "Rangoli Dream",
    description:
      "Intricate rangoli mandala in warm festival colours. Inspires the same patience as drawing your Tihar rangoli — now it stays on your shirt forever.",
    category: "TIHAR",
    price: 899,
    colors: ["Black", "White"],
    sizes: ["S", "M", "L", "XL", "XXL"],
    images: ["/products/tihar-rangoli.svg"],
    stock: 32,
    featured: false,
  },
  {
    slug: "laxmi-puja-steps",
    title: "Laxmi Puja Footprints",
    description:
      "Laxmi Maiya's footprints marked in vermilion powder and diyo oil — the trail that brings prosperity home on Laxmi Puja. A traditional motif with a clean streetwear finish.",
    category: "TIHAR",
    price: 1099,
    comparePrice: 1299,
    colors: ["Black", "Deep Red", "White"],
    sizes: ["M", "L", "XL"],
    images: ["/products/tihar-laxmi.svg"],
    stock: 22,
    featured: false,
  },
  {
    slug: "tihar-owl-guardian",
    title: "Tihar Owl Guardian",
    description:
      "The owl — Laxmi's mount and the silent guardian of wealth. A bold, minimal owl print with warm golden eyes that glow on a maroon chest.",
    category: "TIHAR",
    price: 899,
    colors: ["Black", "White", "Maroon"],
    sizes: ["S", "M", "L", "XL"],
    images: ["/products/tihar-owl.svg"],
    stock: 28,
    featured: false,
  },
  {
    slug: "dashain-tihar-unite",
    title: "Dashain x Tihar Unite",
    description:
      "The best of both festivals on one chest — tika and diyo side by side, framed in marigold. For those who celebrate every single day of the season. Two-shift design, printed with care.",
    category: "BOTH",
    price: 1299,
    colors: ["Black", "White"],
    sizes: ["S", "M", "L", "XL", "XXL"],
    images: ["/products/fest-combo.svg"],
    stock: 40,
    featured: true,
  },
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@dashaintees.com.np";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN" },
    create: {
      name: process.env.ADMIN_NAME || "Store Admin",
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
    },
  });
  console.log(`✔ Admin user ready: ${adminEmail} (password: ${adminPassword})`);

  let created = 0;
  for (const p of products) {
    const { slug, ...data } = p;
    const exists = await prisma.product.findUnique({ where: { slug } });
    if (!exists) {
      await prisma.product.create({
        data: {
          slug,
          ...data,
          colors: JSON.stringify(data.colors),
          sizes: JSON.stringify(data.sizes),
          images: JSON.stringify(data.images),
        },
      });
      created += 1;
    }
  }
  console.log(`✔ Products ready (${created} created, ${products.length} total)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());