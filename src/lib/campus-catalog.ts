import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";

export interface CanonicalUniversity {
  name: string;
  slug: string;
  city: string;
  state: string;
  legacySlugs?: string[];
}

/**
 * Canonical 25 Nigerian universities with exact standardized names & slugs.
 * `legacySlugs` ensures existing production rows are updated in place so
 * vendor, meetup point, and campus setting foreign keys are preserved.
 */
export const CANONICAL_UNIVERSITIES: CanonicalUniversity[] = [
  {
    name: "University of Ibadan",
    slug: "university-of-ibadan",
    city: "Ibadan",
    state: "Oyo",
    legacySlugs: ["ui"],
  },
  {
    name: "University of Lagos",
    slug: "university-of-lagos",
    city: "Akoka, Lagos",
    state: "Lagos",
    legacySlugs: ["unilag"],
  },
  {
    name: "University of Nigeria, Nsukka",
    slug: "university-of-nigeria-nsukka",
    city: "Nsukka",
    state: "Enugu",
    legacySlugs: ["unn"],
  },
  {
    name: "Obafemi Awolowo University",
    slug: "obafemi-awolowo-university",
    city: "Ile-Ife",
    state: "Osun",
    legacySlugs: ["oau"],
  },
  {
    name: "Ahmadu Bello University",
    slug: "ahmadu-bello-university",
    city: "Zaria",
    state: "Kaduna",
    legacySlugs: ["abu", "abu-zaria"],
  },
  {
    name: "Bayero University Kano",
    slug: "bayero-university-kano",
    city: "Kano",
    state: "Kano",
    legacySlugs: ["buk"],
  },
  {
    name: "University of Benin",
    slug: "university-of-benin",
    city: "Benin City",
    state: "Edo",
    legacySlugs: ["uniben"],
  },
  {
    name: "University of Ilorin",
    slug: "university-of-ilorin",
    city: "Ilorin",
    state: "Kwara",
    legacySlugs: ["unilorin"],
  },
  {
    name: "University of Port Harcourt",
    slug: "university-of-port-harcourt",
    city: "Port Harcourt",
    state: "Rivers",
    legacySlugs: ["uniport"],
  },
  {
    name: "University of Calabar",
    slug: "university-of-calabar",
    city: "Calabar",
    state: "Cross River",
    legacySlugs: ["calabar", "unical"],
  },
  {
    name: "Nnamdi Azikiwe University",
    slug: "nnamdi-azikiwe-university",
    city: "Awka",
    state: "Anambra",
    legacySlugs: ["unizik"],
  },
  {
    name: "Federal University Oye-Ekiti",
    slug: "federal-university-oye-ekiti",
    city: "Oye-Ekiti",
    state: "Ekiti",
    legacySlugs: ["oye-ekiti", "fuoye"],
  },
  {
    name: "Federal University Lokoja",
    slug: "federal-university-lokoja",
    city: "Lokoja",
    state: "Kogi",
    legacySlugs: ["fulokoja"],
  },
  {
    name: "Federal University Dutse",
    slug: "federal-university-dutse",
    city: "Dutse",
    state: "Jigawa",
    legacySlugs: ["fud"],
  },
  {
    name: "Federal University Lafia",
    slug: "federal-university-lafia",
    city: "Lafia",
    state: "Nasarawa",
    legacySlugs: ["fulafia"],
  },
  {
    name: "Lagos State University",
    slug: "lagos-state-university",
    city: "Ojo, Lagos",
    state: "Lagos",
    legacySlugs: ["lasu"],
  },
  {
    name: "Rivers State University",
    slug: "rivers-state-university",
    city: "Port Harcourt",
    state: "Rivers",
    legacySlugs: ["rsu"],
  },
  {
    name: "Delta State University",
    slug: "delta-state-university",
    city: "Abraka",
    state: "Delta",
    legacySlugs: ["delsu"],
  },
  {
    name: "Ekiti State University",
    slug: "ekiti-state-university",
    city: "Ado-Ekiti",
    state: "Ekiti",
    legacySlugs: ["eksu"],
  },
  {
    name: "Kwara State University",
    slug: "kwara-state-university",
    city: "Malete",
    state: "Kwara",
    legacySlugs: ["kwasu"],
  },
  {
    name: "Covenant University",
    slug: "covenant-university",
    city: "Ota",
    state: "Ogun",
  },
  {
    name: "Babcock University",
    slug: "babcock-university",
    city: "Ilishan-Remo",
    state: "Ogun",
  },
  {
    name: "Afe Babalola University",
    slug: "afe-babalola-university",
    city: "Ado-Ekiti",
    state: "Ekiti",
    legacySlugs: ["abuad"],
  },
  {
    name: "Bowen University",
    slug: "bowen-university",
    city: "Iwo",
    state: "Osun",
  },
  {
    name: "Redeemer's University",
    slug: "redeemers-university",
    city: "Ede",
    state: "Osun",
    legacySlugs: ["redeemers"],
  },
  {
    name: "Nile University of Nigeria",
    slug: "nile-university-of-nigeria",
    city: "Abuja",
    state: "FCT",
  },
  {
    name: "Lead City University",
    slug: "lead-city-university",
    city: "Ibadan",
    state: "Oyo",
  },
  {
    name: "Bells University of Technology",
    slug: "bells-university-of-technology",
    city: "Ota",
    state: "Ogun",
  },
  {
    name: "Caleb University",
    slug: "caleb-university",
    city: "Imota, Lagos",
    state: "Lagos",
  },
  {
    name: "Madonna University Nigeria",
    slug: "madonna-university-nigeria",
    city: "Elele",
    state: "Rivers",
  },
];

/**
 * Spelling, capitalization, and city/state fixes for other existing enlisted campuses
 * outside the 25-university list. Only updates if the row already exists.
 */
export const EXISTING_CAMPUS_CLEANUPS: Array<{
  matchSlugs: string[];
  name: string;
  slug: string;
  city: string;
  state: string;
}> = [
  {
    matchSlugs: ["akwaibom-state-university", "akwa-ibom-state-university"],
    name: "Akwa Ibom State University",
    slug: "akwa-ibom-state-university",
    city: "Ikot Akpaden",
    state: "Akwa Ibom",
  },
  {
    matchSlugs: ["abia-state-university"],
    name: "Abia State University",
    slug: "abia-state-university",
    city: "Uturu",
    state: "Abia",
  },
  {
    matchSlugs: ["ajayi-crowther-university"],
    name: "Ajayi Crowther University",
    slug: "ajayi-crowther-university",
    city: "Oyo",
    state: "Oyo",
  },
  {
    matchSlugs: ["bamidele-olumilua-university"],
    name: "Bamidele Olumilua University of Education, Science and Technology",
    slug: "bamidele-olumilua-university",
    city: "Ikere-Ekiti",
    state: "Ekiti",
  },
  {
    matchSlugs: ["lasued"],
    name: "Lagos State University of Education",
    slug: "lasued",
    city: "Oto-Ijanikin",
    state: "Lagos",
  },
  {
    matchSlugs: ["uniosun"],
    name: "Osun State University",
    slug: "uniosun",
    city: "Osogbo",
    state: "Osun",
  },
];

export async function syncCanonicalUniversities(adminUserId?: string) {
  const created: string[] = [];
  const updated: string[] = [];
  const cleaned: string[] = [];

  for (const uni of CANONICAL_UNIVERSITIES) {
    const candidateSlugs = [uni.slug, ...(uni.legacySlugs || [])];

    const existing = await prisma.campus.findFirst({
      where: {
        OR: [
          { slug: { in: candidateSlugs } },
          { name: { equals: uni.name, mode: "insensitive" } },
        ],
      },
    });

    let campusId: string;

    if (existing) {
      const needsUpdate =
        existing.name !== uni.name ||
        existing.slug !== uni.slug ||
        existing.city !== uni.city ||
        existing.state !== uni.state ||
        !existing.isActive;

      if (needsUpdate) {
        await prisma.campus.update({
          where: { id: existing.id },
          data: {
            name: uni.name,
            slug: uni.slug,
            city: uni.city,
            state: uni.state,
            isActive: true,
          },
        });
        updated.push(`${existing.name} (${existing.slug}) -> ${uni.name} (${uni.slug})`);
      }
      campusId = existing.id;
    } else {
      const newCampus = await prisma.campus.create({
        data: {
          name: uni.name,
          slug: uni.slug,
          city: uni.city,
          state: uni.state,
          isActive: true,
        },
      });
      created.push(`${uni.name} (${uni.slug})`);
      campusId = newCampus.id;
    }

    await prisma.campusSetting.upsert({
      where: { campusId },
      update: {},
      create: {
        campusId,
        guestVendorsEnabled: true,
        guestVendorCap: 50,
      },
    });
  }

  for (const fix of EXISTING_CAMPUS_CLEANUPS) {
    const existing = await prisma.campus.findFirst({
      where: { slug: { in: fix.matchSlugs } },
    });

    if (existing) {
      const needsUpdate =
        existing.name !== fix.name ||
        existing.slug !== fix.slug ||
        existing.city !== fix.city ||
        existing.state !== fix.state;

      if (needsUpdate) {
        await prisma.campus.update({
          where: { id: existing.id },
          data: {
            name: fix.name,
            slug: fix.slug,
            city: fix.city,
            state: fix.state,
          },
        });
        cleaned.push(`${existing.name} -> ${fix.name}`);
      }
    }
  }

  try {
    revalidateTag("campuses");
  } catch {
    // Ignore outside Next.js request lifecycle
  }

  if (adminUserId) {
    await prisma.activityLog
      .create({
        data: {
          userId: adminUserId,
          action: "CAMPUSES_SYNCED",
          entityType: "Campus",
          entityId: "canonical-universities",
          metadataJson: JSON.stringify({
            createdCount: created.length,
            updatedCount: updated.length,
            cleanedCount: cleaned.length,
          }),
        },
      })
      .catch(() => null);
  }

  const totalCampuses = await prisma.campus.count({ where: { isActive: true } });

  return {
    created,
    updated,
    cleaned,
    totalCampuses,
  };
}
