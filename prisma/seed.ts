import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/security";
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_DEFINITIONS,
  ROLE_NAMES,
} from "../src/lib/permissions";
import { buildGoogleMapsUrl } from "../src/lib/karnataka";
import { KARNATAKA_PART_1 } from "./karnataka-part1";
import { KARNATAKA_PART_2 } from "./karnataka-part2";

const prisma = new PrismaClient();

export async function seedDatabase() {
  console.log("Seeding roles, permissions, and full Karnataka coverage...");

  const roleDefs = [
    {
      name: ROLE_NAMES.TOURIST,
      label: "Tourist",
      description: "Explore destinations, plan trips, save favourites, book guides, and write reviews.",
    },
    {
      name: ROLE_NAMES.COMMUNITY_MEMBER,
      label: "Local Community Member",
      description: "Contribute local attractions, hidden gems, cultural traditions, and community events.",
    },
    {
      name: ROLE_NAMES.BUSINESS_OWNER,
      label: "Local Business Owner",
      description: "Manage homestays, local shops, restaurants, marketplace items, and customer reviews.",
    },
    {
      name: ROLE_NAMES.GUIDE,
      label: "Tourism Guide",
      description: "Offer verified guided tours, cultural walks, and manage booking requests.",
    },
    {
      name: ROLE_NAMES.SUPER_ADMIN,
      label: "Main Administrator (Owner)",
      description: "Full platform governance, RBAC, permission overrides, moderation, and security audits.",
    },
  ];

  const rolesMap: Record<string, string> = {};
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { label: r.label, description: r.description },
      create: { name: r.name, label: r.label, description: r.description, isSystem: true },
    });
    rolesMap[r.name] = role.id;
  }

  const permMap: Record<string, string> = {};
  for (const p of PERMISSION_DEFINITIONS) {
    const perm = await prisma.permission.upsert({
      where: { key: p.key },
      update: { label: p.label, category: p.category, description: p.description },
      create: p,
    });
    permMap[p.key] = perm.id;
  }

  for (const [roleName, permKeys] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
    const roleId = rolesMap[roleName];
    if (!roleId) continue;
    for (const p of PERMISSION_DEFINITIONS) {
      const permissionId = permMap[p.key];
      const allowed = permKeys.includes(p.key);
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: {},
        create: { roleId, permissionId, allowed },
      });
    }
  }

  await prisma.platformSetting.upsert({
    where: { id: "global" },
    update: {},
    create: {
      id: "global",
      platformName: "NammaGram Community Tourism — Karnataka",
      ownerInitialized: false,
      allowRegistration: true,
      requireEmailVerification: false,
      allowImageUploads: true,
      allowVideoUploads: true,
      allowReviewPublishing: true,
      allowDestinationSubmissions: true,
      allowBusinessRegistrations: true,
      allowEventPublishing: true,
      maxImageSizeMb: 5,
      maxVideoSizeMb: 25,
      defaultUserMaxUploads: 25,
      moderationMode: "PRE_APPROVE",
      announcementBanner:
        "Discover All of Karnataka! Zero-plastic village trails, heritage circuits & verified local homestays.",
    },
  });

  // Sample non-admin users (upserted safely)
  const tourist = await prisma.user.upsert({
    where: { email: "aarav@example.com" },
    update: {},
    create: {
      fullName: "Aarav Nair",
      email: "aarav@example.com",
      phone: "+91 98450 11223",
      passwordHash: hashPassword("Tourist@123"),
      roleId: rolesMap[ROLE_NAMES.TOURIST],
      status: "ACTIVE",
      emailVerified: true,
      contributionScore: 45,
      preferredLanguage: "en",
    },
  });

  const community = await prisma.user.upsert({
    where: { email: "kavya@example.com" },
    update: {},
    create: {
      fullName: "Kavya Hegde",
      email: "kavya@example.com",
      phone: "+91 98450 33445",
      passwordHash: hashPassword("Community@123"),
      roleId: rolesMap[ROLE_NAMES.COMMUNITY_MEMBER],
      status: "ACTIVE",
      emailVerified: true,
      contributionScore: 320,
      preferredLanguage: "kn",
    },
  });

  const bizOwner = await prisma.user.upsert({
    where: { email: "ramesh@example.com" },
    update: {},
    create: {
      fullName: "Ramesh Gowda",
      email: "ramesh@example.com",
      phone: "+91 98450 55667",
      passwordHash: hashPassword("Business@123"),
      roleId: rolesMap[ROLE_NAMES.BUSINESS_OWNER],
      status: "ACTIVE",
      emailVerified: true,
      contributionScore: 180,
      preferredLanguage: "en",
    },
  });

  const guideUser = await prisma.user.upsert({
    where: { email: "meera@example.com" },
    update: {},
    create: {
      fullName: "Meera Shetty",
      email: "meera@example.com",
      phone: "+91 98450 77889",
      passwordHash: hashPassword("Guide@123"),
      roleId: rolesMap[ROLE_NAMES.GUIDE],
      status: "ACTIVE",
      emailVerified: true,
      contributionScore: 260,
      preferredLanguage: "en",
    },
  });

  const guideUser2 = await prisma.user.upsert({
    where: { email: "suresh@example.com" },
    update: {},
    create: {
      fullName: "Suresh Kulkarni",
      email: "suresh@example.com",
      phone: "+91 98450 99001",
      passwordHash: hashPassword("Guide@123"),
      roleId: rolesMap[ROLE_NAMES.GUIDE],
      status: "ACTIVE",
      emailVerified: true,
      contributionScore: 195,
      preferredLanguage: "kn",
    },
  });

  const guideUser3 = await prisma.user.upsert({
    where: { email: "basavaraj@example.com" },
    update: {},
    create: {
      fullName: "Basavaraj Patil",
      email: "basavaraj@example.com",
      phone: "+91 98450 22334",
      passwordHash: hashPassword("Guide@123"),
      roleId: rolesMap[ROLE_NAMES.GUIDE],
      status: "ACTIVE",
      emailVerified: true,
      contributionScore: 240,
      preferredLanguage: "kn",
    },
  });

  const guideUser4 = await prisma.user.upsert({
    where: { email: "priya@example.com" },
    update: {},
    create: {
      fullName: "Priya Kamath",
      email: "priya@example.com",
      phone: "+91 98450 44556",
      passwordHash: hashPassword("Guide@123"),
      roleId: rolesMap[ROLE_NAMES.GUIDE],
      status: "ACTIVE",
      emailVerified: true,
      contributionScore: 215,
      preferredLanguage: "en",
    },
  });

  // Standardize any legacy Bagalkote district spelling to Bagalkot
  await prisma.destination.updateMany({
    where: { district: "Bagalkote" },
    data: { district: "Bagalkot" },
  });

  // Upsert comprehensive verified destinations across ALL 31 Districts of Karnataka
  const allKarnatakaDestinations = [...KARNATAKA_PART_1, ...KARNATAKA_PART_2];
  const createdDestsBySlug: Record<string, string> = {};
  const verifiedAt = new Date("2026-12-04T00:00:00Z");

  for (const d of allKarnatakaDestinations) {
    const { imageUrl, ...rest } = d;
    const googleMapsUrl = buildGoogleMapsUrl(d.latitude, d.longitude);
    const existing = await prisma.destination.findUnique({ where: { slug: d.slug } });
    if (!existing) {
      const created = await prisma.destination.create({
        data: {
          ...rest,
          state: "Karnataka",
          googleMapsUrl,
          lastVerifiedAt: verifiedAt,
          status: "APPROVED",
          submittedById: community.id,
          images: {
            create: {
              url: imageUrl,
              caption: d.title,
              mediaType: "IMAGE",
              isPrimary: true,
              status: "APPROVED",
              uploadedById: community.id,
            },
          },
        },
      });
      createdDestsBySlug[d.slug] = created.id;
    } else {
      const updated = await prisma.destination.update({
        where: { id: existing.id },
        data: {
          ...rest,
          state: "Karnataka",
          googleMapsUrl,
          lastVerifiedAt: verifiedAt,
        },
      });
      createdDestsBySlug[d.slug] = updated.id;
    }
  }

  // Businesses & Marketplace across Karnataka
  const businessesData = [
    {
      ownerId: bizOwner.id,
      name: "Kaveri Shade Eco-Homestay",
      slug: "kaveri-shade-eco-homestay",
      category: "HOMESTAY",
      description:
        "Solar-powered traditional Malnad heritage homestay overlooking organic coffee estates. Home-cooked seasonal meals and guided plantation walks included.",
      locationName: "Madikeri, Kodagu",
      address: "Survey 42, Galibeedu Road, Madikeri 571201",
      latitude: 12.4352,
      longitude: 75.7295,
      phone: "+91 98450 55667",
      email: "stay@kaverishade.example",
      openingHours: "24 Hours (Check-in 12:00 PM)",
      servicesOffered: JSON.stringify([
        "Organic Breakfast & Dinner",
        "Coffee Estate Walk",
        "Solar Hot Water",
        "EV Charging Point",
      ]),
      marketplaceItems: JSON.stringify([
        { name: "Shade-Grown Arabica Beans (500g)", price: "₹480", description: "Single-estate medium roast" },
        { name: "Wild Forest Honey (350g)", price: "₹360", description: "Ethically harvested by local Soliga collective" },
      ]),
      offersText: "15% off on 3+ night eco-stays booked directly through NammaGram!",
      coverImageUrl: "/images/eco-homestay.jpg",
      viewCount: 540,
    },
    {
      ownerId: bizOwner.id,
      name: "Bale-Ele Malnad Kitchen",
      slug: "bale-ele-malnad-kitchen",
      category: "RESTAURANT",
      description:
        "Authentic community-run banana-leaf kitchen serving heirloom millet dishes, bamboo-shoot curries, and brass-tumbler filter coffee sourced from village farms.",
      locationName: "Agumbe, Shivamogga",
      address: "Main Bazaar Road, Near Sunset Point, Agumbe",
      latitude: 13.504,
      longitude: 75.091,
      phone: "+91 98450 66778",
      openingHours: "07:30 AM - 09:30 PM",
      servicesOffered: JSON.stringify([
        "Traditional Banana Leaf Meals",
        "Vegan & Jain Options",
        "Zero-Plastic Takeaway",
      ]),
      marketplaceItems: JSON.stringify([
        { name: "Homemade Kokum Concentrate", price: "₹220", description: "Sun-cured coastal refresher" },
      ]),
      offersText: "Complimentary jaggery-ginger welcome drink for hikers!",
      coverImageUrl: "/images/spice-cuisine.jpg",
      viewCount: 410,
    },
    {
      ownerId: community.id,
      name: "VanaShilpa Artisan Collective",
      slug: "vanashilpa-artisan-collective",
      category: "MARKETPLACE",
      description:
        "Fair-trade rural cooperative showcasing handwoven bamboo baskets, natural-dyed handloom stoles, and wood-fired terracotta cookware made by 25 village families.",
      locationName: "Kumta, Uttara Kannada",
      address: "Craft Haat Lane, Kumta",
      latitude: 14.426,
      longitude: 74.415,
      phone: "+91 98450 33445",
      openingHours: "09:30 AM - 06:30 PM",
      servicesOffered: JSON.stringify([
        "Live Weaving Demos",
        "Pottery Wheel Workshop",
        "Nationwide Eco Packaging",
      ]),
      marketplaceItems: JSON.stringify([
        { name: "Handwoven Bamboo Picnic Basket", price: "₹750", description: "Seasoned river bamboo" },
        { name: "Terracotta Curd & Water Pot", price: "₹420", description: "Naturally cooling clayware" },
        { name: "Areca-Leaf Spice Box", price: "₹310", description: "Zero-plastic handmade organizer" },
      ]),
      offersText: "100% of proceeds go directly to artisan households.",
      coverImageUrl: "/images/local-artisan.jpg",
      viewCount: 380,
    },
    {
      ownerId: bizOwner.id,
      name: "Tungabhadra Heritage Courtyard Stay",
      slug: "tungabhadra-heritage-courtyard-stay",
      category: "ECO_LODGE",
      description:
        "Stone-built eco-lodge nestled among Hampi's banana plantations and boulders, offering bicycle rentals, sunrise coracle coordination, and North Karnataka Jolada Rotti meals.",
      locationName: "Hampi, Vijayanagara",
      address: "Anegundi Ferry Road, Hampi",
      latitude: 15.3495,
      longitude: 76.489,
      phone: "+91 98450 88112",
      openingHours: "24 Hours",
      servicesOffered: JSON.stringify(["Bicycle Rentals", "Jolada Rotti Dinner", "Sunset Boulder Walk"]),
      marketplaceItems: JSON.stringify([
        { name: "Banana-Fiber Handwoven Mat", price: "₹550", description: "Made by Anegundi women's collective" },
      ]),
      offersText: "Free bicycle rental for 2+ night eco-stays.",
      coverImageUrl: "/images/hampi-ruins.jpg",
      viewCount: 620,
    },
    {
      ownerId: community.id,
      name: "Channapatna Lacquerware Guild",
      slug: "channapatna-lacquerware-guild",
      category: "ARTISAN",
      description:
        "GI-tagged traditional toy makers crafting safe, organic turmeric-and-indigo dyed ivory-wood toys, kitchenware, and home decor.",
      locationName: "Channapatna, Ramanagara",
      address: "B.M. Road Craft Cluster, Channapatna",
      latitude: 12.6518,
      longitude: 77.2067,
      phone: "+91 98450 77441",
      openingHours: "09:00 AM - 07:30 PM",
      servicesOffered: JSON.stringify(["Live Lathe Turning Demo", "Custom Corporate Eco-Gifts"]),
      marketplaceItems: JSON.stringify([
        { name: "Traditional Wooden Chess Set", price: "₹950", description: "Natural vegetable dye finish" },
        { name: "Child-Safe Lacquerware Rattles (Set of 3)", price: "₹380", description: "Non-toxic organic dyes" },
      ]),
      offersText: "10% community discount on workshop + craft combo.",
      coverImageUrl: "/images/local-artisan.jpg",
      viewCount: 495,
    },
    {
      ownerId: bizOwner.id,
      name: "Karavali Coastal Spice & Kitchen",
      slug: "karavali-coastal-spice-kitchen",
      category: "RESTAURANT",
      description:
        "Family-run coastal kitchen serving authentic Udupi & Mangalorean heirloom recipes—neer dosa, jackfruit payasa, and organic kokum coolers.",
      locationName: "Kaup, Udupi",
      address: "Lighthouse Beach Road, Kaup, Udupi",
      latitude: 13.224,
      longitude: 74.738,
      phone: "+91 98450 66123",
      openingHours: "08:00 AM - 10:00 PM",
      servicesOffered: JSON.stringify(["Coastal Heritage Thali", "Cooking Demos", "Fresh Coconut Bar"]),
      marketplaceItems: JSON.stringify([
        { name: "Udupi Sambar & Rasam Spice Duo", price: "₹290", description: "Stone-ground heirloom spices" },
      ]),
      offersText: "Sunset coastal tea complimentary with dinner.",
      coverImageUrl: "/images/spice-cuisine.jpg",
      viewCount: 360,
    },
  ];

  for (const b of businessesData) {
    await prisma.business.upsert({
      where: { slug: b.slug },
      update: {},
      create: {
        ...b,
        status: "APPROVED",
        isVerified: true,
      },
    });
  }

  // Guides covering Malnad, North Karnataka, Mysuru & Coastal Karnataka
  const guidesData = [
    {
      userId: guideUser.id,
      bio: "Certified naturalist and Western Ghats cultural storyteller with 8 years leading small-group eco-treks, birding mornings, and village heritage walks.",
      languages: JSON.stringify(["English", "Kannada", "Hindi", "Tulu"]),
      expertise: JSON.stringify(["Eco-Trails", "Birdwatching", "Heritage Walks", "Photography"]),
      servicesOffered: "Half-day forest walk, Full-day waterfall & spice trail, Custom accessible heritage tour",
      hourlyRate: 600,
      phone: "+91 98450 77889",
      locationName: "Madikeri & Agumbe (Malnad)",
      experienceYears: 8,
      ratingAvg: 4.9,
      totalReviews: 1,
    },
    {
      userId: guideUser2.id,
      bio: "Architectural historian and community elder guiding immersive Hoysala & Mysuru temple sculpture walks, artisan studio visits, and culinary heritage tours.",
      languages: JSON.stringify(["Kannada", "English", "Hindi"]),
      expertise: JSON.stringify(["Hoysala Architecture", "Mysuru Heritage", "Artisan Villages"]),
      servicesOffered: "Belavadi & Mysuru heritage storytelling, Channapatna artisan workshop visits",
      hourlyRate: 500,
      phone: "+91 98450 99001",
      locationName: "Mysuru, Belavadi & Chikkamagaluru",
      experienceYears: 12,
      ratingAvg: 4.8,
      totalReviews: 0,
    },
    {
      userId: guideUser3.id,
      bio: "Kalyana & Kittur Karnataka heritage specialist certified in Hampi, Badami-Pattadakal, Bidar Karez aqueducts, and Vijayapura Deccan history.",
      languages: JSON.stringify(["Kannada", "English", "Hindi", "Marathi"]),
      expertise: JSON.stringify(["UNESCO Hampi", "Badami Caves", "Bidar Fort & Karez", "Deccan History"]),
      servicesOffered: "Sunrise boulder & coracle walks, Badami sandstone cave tours, Bidriware craft trail",
      hourlyRate: 550,
      phone: "+91 98450 22334",
      locationName: "Hampi, Badami & Bidar (North Karnataka)",
      experienceYears: 10,
      ratingAvg: 4.9,
      totalReviews: 0,
    },
    {
      userId: guideUser4.id,
      bio: "Karavali coastal ecologist leading Gokarna headland treks, Yana cave trails, and Udupi mangrove kayak safaris.",
      languages: JSON.stringify(["English", "Kannada", "Konkani", "Tulu", "Hindi"]),
      expertise: JSON.stringify(["Coastal Trails", "Mangrove Kayaking", "Yana Caves", "Karavali Cuisine"]),
      servicesOffered: "Gokarna headland sunrise trek, Udupi mangrove ecology tour, Kumta craft village walk",
      hourlyRate: 550,
      phone: "+91 98450 44556",
      locationName: "Gokarna, Kumta & Udupi (Coastal Karnataka)",
      experienceYears: 6,
      ratingAvg: 4.8,
      totalReviews: 0,
    },
  ];

  for (const g of guidesData) {
    await prisma.guide.upsert({
      where: { userId: g.userId },
      update: {},
      create: {
        ...g,
        isVerified: true,
        verificationStatus: "APPROVED",
      },
    });
  }

  // Events & Festivals across Karnataka (seed if fewer than 4 events exist)
  const evCount = await prisma.event.count();
  if (evCount < 4) {
    const eventsToCreate = [
      {
        title: "Kodagu Harvest & Folk Lamp Festival",
        description:
          "Annual community celebration featuring traditional Puttari folk dances, bamboo craft stalls, and organic coffee tastings.",
        category: "FESTIVAL",
        traditionStory:
          "Celebrated after the first paddy harvest, villagers gather with brass oil lamps to honor ancestral fields and share sweet rice delicacies.",
        locationName: "Madikeri Village Grounds, Kodagu",
        destinationId: createdDestsBySlug["madikeri-mist-valley"] ?? null,
        startDate: new Date(Date.now() + 7 * 86400000),
        endDate: new Date(Date.now() + 9 * 86400000),
        imageUrl: "/images/cultural-festival.jpg",
        organizerId: community.id,
        status: "APPROVED" as const,
        isFeatured: true,
      },
      {
        title: "Zero-Plastic Rainforest Trail Drive",
        description:
          "Join local youth volunteers and eco-guides for a morning conservation walk and native sapling planting in Agumbe.",
        category: "ECO_DRIVE",
        traditionStory:
          "Inspired by sacred grove traditions (Devara Kadu) where communities protect patches of old-growth forest.",
        locationName: "Agumbe Trailhead, Shivamogga",
        destinationId: createdDestsBySlug["joginagundi-hidden-falls"] ?? null,
        startDate: new Date(Date.now() + 14 * 86400000),
        endDate: new Date(Date.now() + 14 * 86400000),
        imageUrl: "/images/forest-trail.jpg",
        organizerId: community.id,
        status: "APPROVED" as const,
        isFeatured: true,
      },
      {
        title: "Hampi Tungabhadra Heritage Music Evening",
        description:
          "Acoustic classical & folk evening beneath the granite hills of Hampi, paired with Anegundi banana-fiber craft stalls.",
        category: "CULTURAL",
        traditionStory:
          "Revives the Vijayanagara tradition of open-air courtyard performances celebrating poetry, stone craft, and river stewardship.",
        locationName: "Virupaksha Bazaar, Hampi",
        destinationId: createdDestsBySlug["hampi-boulder-heritage-coracle"] ?? null,
        startDate: new Date(Date.now() + 20 * 86400000),
        endDate: new Date(Date.now() + 21 * 86400000),
        imageUrl: "/images/hampi-ruins.jpg",
        organizerId: community.id,
        status: "APPROVED" as const,
        isFeatured: true,
      },
      {
        title: "Channapatna & Mysuru Craft Haat Workshop",
        description:
          "Hands-on weekend workshop with master wooden toy turners and Mysuru rosewood inlay artisans.",
        category: "WORKSHOP",
        traditionStory:
          "Over two centuries of non-toxic lacquerware craftsmanship passed down across artisan households in Ramanagara.",
        locationName: "Channapatna Craft Cluster, Ramanagara",
        destinationId: createdDestsBySlug["channapatna-artisan-toy-village"] ?? null,
        startDate: new Date(Date.now() + 25 * 86400000),
        endDate: new Date(Date.now() + 26 * 86400000),
        imageUrl: "/images/local-artisan.jpg",
        organizerId: community.id,
        status: "APPROVED" as const,
        isFeatured: false,
      },
    ];

    for (const ev of eventsToCreate) {
      const exists = await prisma.event.findFirst({ where: { title: ev.title } });
      if (!exists) {
        await prisma.event.create({ data: ev });
      }
    }
  }

  // Seed initial sample review & travel plan if empty
  const reviewCount = await prisma.review.count();
  if (reviewCount === 0 && createdDestsBySlug["madikeri-mist-valley"]) {
    await prisma.review.create({
      data: {
        authorId: tourist.id,
        destinationId: createdDestsBySlug["madikeri-mist-valley"],
        rating: 5,
        title: "Breathtaking sunrise and warm local hosts!",
        comment:
          "The community-managed trail was spotless, quiet, and deeply rewarding. Our guide pointed out endemic birds and coffee processing methods.",
        status: "APPROVED",
      },
    });
  }

  const planCount = await prisma.travelPlan.count();
  if (planCount === 0) {
    await prisma.travelPlan.create({
      data: {
        userId: tourist.id,
        title: "Grand Karnataka Heritage, Coast & Malnad Circuit",
        description: "5-day slow travel itinerary from Mysuru & Madikeri through Agumbe and Gokarna to Hampi.",
        startDate: new Date(Date.now() + 10 * 86400000),
        endDate: new Date(Date.now() + 14 * 86400000),
        budgetEstimate: 14500,
        itemsJson: JSON.stringify([
          { day: 1, place: "Mysuru Living Heritage Quarter", activity: "Devaraja Market walk & craft studios", time: "08:30 AM" },
          { day: 2, place: "Madikeri Mist & Coffee Valley", activity: "Coffee walk & eco-homestay", time: "07:00 AM" },
          { day: 3, place: "Gokarna Karavali Coastal Trail", activity: "Headland trek & coastal sunset", time: "04:00 PM" },
          { day: 4, place: "Hampi Boulder Ruins", activity: "Sunrise Virupaksha & coracle crossing", time: "06:30 AM" },
        ]),
        isPublic: false,
      },
    });
  }

  console.log("Full Karnataka database seed completed successfully.");
}

if (require.main === module) {
  seedDatabase()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
