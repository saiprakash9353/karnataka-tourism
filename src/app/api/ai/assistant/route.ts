import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { KARNATAKA_DISTRICTS } from "@/lib/karnataka";

const querySchema = z.object({
  message: z.string().min(2).max(500),
  language: z.enum(["en", "kn", "hi"]).default("en"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = querySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
    }

    const query = parsed.data.message.toLowerCase();

    const [destinations, businesses, guides, events] = await Promise.all([
      prisma.destination.findMany({
        where: { status: "APPROVED" },
        orderBy: { popularityScore: "desc" },
      }),
      prisma.business.findMany({
        where: { status: "APPROVED" },
        take: 10,
      }),
      prisma.guide.findMany({
        where: { verificationStatus: "APPROVED" },
        include: { user: { select: { fullName: true } } },
        take: 6,
      }),
      prisma.event.findMany({
        where: { status: "APPROVED" },
        take: 6,
      }),
    ]);

    // Check if user mentioned any of the 31 Karnataka districts
    const mentionedDistrict = KARNATAKA_DISTRICTS.find(
      (dist) =>
        query.includes(dist.toLowerCase()) ||
        (dist === "Chikkamagaluru" && query.includes("chikmagalur")) ||
        (dist === "Vijayapura" && query.includes("bijapur")) ||
        (dist === "Kalaburagi" && query.includes("gulbarga")) ||
        (dist === "Shivamogga" && query.includes("shimoga")) ||
        (dist === "Belagavi" && query.includes("belgaum")) ||
        (dist === "Bengaluru Urban" && query.includes("bangalore")) ||
        (dist === "Mysuru" && query.includes("mysore")) ||
        (dist === "Tumakuru" && query.includes("tumkur")) ||
        (dist === "Kodagu" && query.includes("coorg"))
    );

    const categoryMatchers: Array<[string[], string]> = [
      [["waterfall", "falls"], "WATERFALL"],
      [["fort", "palace", "citadel"], "FORT_PALACE"],
      [["temple", "shrine", "basadi", "gurudwara", "pilgrim"], "TEMPLE"],
      [["beach", "coast", "island", "sea"], "BEACH_COASTAL"],
      [["wildlife", "sanctuary", "bird", "bear", "blackbuck", "vulture"], "WILDLIFE"],
      [["national park", "tiger", "safari"], "NATIONAL_PARK"],
      [["cave", "rock", "boulder", "monolith"], "CAVE_ROCK"],
      [["museum", "gallery", "sculpture"], "MUSEUM_GALLERY"],
      [["lake", "dam", "reservoir", "tank"], "LAKE_DAM"],
      [["river", "backwater", "kayak", "coracle"], "RIVER_BACKWATER"],
      [["hill", "peak", "sunrise", "viewpoint"], "HILL_STATION"],
      [["trek", "adventure", "climb"], "ADVENTURE"],
      [["food", "dosa", "peda", "cuisine", "eat"], "LOCAL_FOOD"],
    ];

    const matchedCategory = categoryMatchers.find(([kws]) =>
      kws.some((kw) => query.includes(kw))
    )?.[1];

    let matchedDestinations = destinations.filter((d) => {
      if (mentionedDistrict && d.district !== mentionedDistrict) return false;
      if (matchedCategory && d.category !== matchedCategory) return false;
      if (query.includes("hidden") && !d.isHiddenGem) return false;
      if (query.includes("eco") && !d.isEcoCertified) return false;
      if (query.includes("family") && !d.isFamilyFriendly) return false;
      if (query.includes("one day") || query.includes("one-day") || query.includes("1 day")) {
        if (d.tripType !== "ONE_DAY") return false;
      }
      if (query.includes("weekend") || query.includes("two day") || query.includes("2 day")) {
        if (d.tripType !== "WEEKEND" && d.tripType !== "TWO_DAY") return false;
      }
      if (query.includes("budget") && d.budgetTier !== "BUDGET") return false;

      if (!mentionedDistrict && !matchedCategory && !query.includes("hidden") && !query.includes("eco") && !query.includes("family") && !query.includes("budget") && !query.includes("weekend") && !query.includes("one day")) {
        return (
          d.title.toLowerCase().includes(query) ||
          d.locationName.toLowerCase().includes(query) ||
          d.taluk.toLowerCase().includes(query) ||
          d.description.toLowerCase().includes(query)
        );
      }
      return true;
    });

    if (matchedDestinations.length === 0 && mentionedDistrict) {
      matchedDestinations = destinations.filter((d) => d.district === mentionedDistrict);
    }
    if (matchedDestinations.length === 0) {
      matchedDestinations = destinations.slice(0, 4);
    }

    // Optional Gemini API integration if configured on server
    if (process.env.GEMINI_API_KEY) {
      try {
        const contextText = JSON.stringify({
          totalDistrictsCovered: 31,
          matchedPlaces: matchedDestinations.slice(0, 8).map((d) => ({
            title: d.title,
            district: d.district,
            taluk: d.taluk,
            category: d.category,
            bestTime: d.bestTimeToVisit,
            duration: d.recommendedDuration,
            food: d.localFoodRecommendations,
            transport: d.transportationInfo,
            accessibility: d.accessibilityInfo,
            source: d.officialSourceName,
          })),
          guides: guides.slice(0, 4).map((g) => ({
            name: g.user.fullName,
            location: g.locationName,
            rate: g.hourlyRate,
          })),
        });

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are NammaGram Karnataka Tourism AI covering all 31 districts of Karnataka. Answer accurately and concisely in language "${parsed.data.language}" using ONLY this verified database context (never invent ticket prices or hours): ${contextText}\n\nQuestion: ${parsed.data.message}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return NextResponse.json({
              reply: text,
              recommendations: matchedDestinations.slice(0, 4).map((d) => ({
                id: d.id,
                title: d.title,
                locationName: `${d.taluk}, ${d.district}`,
                category: d.category,
              })),
            });
          }
        }
      } catch {
        // Fall back cleanly to grounded DB concierge
      }
    }

    const lines: string[] = [];

    if (query.includes("emergency") || query.includes("hospital") || query.includes("police") || query.includes("safe")) {
      lines.push(
        "Karnataka Emergency & Safety Helplines: National Emergency 112 • Ambulance 108 • Tourist Helpline 1363 • Forest & Wildlife Helpline 1926."
      );
      if (mentionedDistrict && matchedDestinations[0]) {
        lines.push(`${mentionedDistrict} info: ${matchedDestinations[0].emergencyInfo}`);
      }
    } else if (query.includes("stay") || query.includes("homestay") || query.includes("marketplace") || query.includes("shop")) {
      lines.push("Verified local homestays, kitchens & artisan collectives across Karnataka:");
      for (const b of businesses.slice(0, 4)) {
        lines.push(`• ${b.name} (${b.category}, ${b.locationName}) — ${b.offersText || b.openingHours}`);
      }
    } else if (query.includes("guide")) {
      lines.push("Verified Karnataka community tourism guides:");
      for (const g of guides.slice(0, 4)) {
        lines.push(`• ${g.user.fullName} — ${g.locationName} (₹${g.hourlyRate}/hr)`);
      }
    } else if (query.includes("event") || query.includes("festival")) {
      lines.push("Upcoming Karnataka festivals, craft workshops & eco-drives:");
      for (const ev of events.slice(0, 4)) {
        lines.push(`• ${ev.title} (${ev.locationName} • ${new Date(ev.startDate).toDateString()})`);
      }
    } else {
      const header = mentionedDistrict
        ? `Verified Karnataka Tourism picks for ${mentionedDistrict} District:`
        : "Top verified recommendations across Karnataka's 31 districts:";
      lines.push(header);
      for (const d of matchedDestinations.slice(0, 4)) {
        lines.push(
          `• ${d.title} (${d.taluk}, ${d.district}) — ${d.recommendedDuration} • Best: ${d.bestTimeToVisit}. Food: ${d.localFoodRecommendations || "Local Karnataka cuisine"}.`
        );
      }
    }

    return NextResponse.json({
      reply: lines.join("\n"),
      recommendations: matchedDestinations.slice(0, 4).map((d) => ({
        id: d.id,
        title: d.title,
        locationName: `${d.taluk}, ${d.district}`,
        category: d.category,
      })),
    });
  } catch {
    return NextResponse.json({ error: "Assistant unavailable." }, { status: 500 });
  }
}
