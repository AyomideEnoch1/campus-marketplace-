export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signToken, AUTH_COOKIE_NAME, AUTH_COOKIE_MAX_AGE } from "@/lib/auth";
import { createAndSendVerificationEmail, sendWelcomeOnSignIn } from "@/lib/email-service";
import { cleanPhoneNumber } from "@/lib/utils";

const loginSchema = z.object({
  identifier: z.string().min(2, "Please enter your email or phone number").optional(),
  email: z.string().optional(),
  password: z.string().min(1, "Please enter your password"),
  role: z.enum(["buyer", "vendor", "BUYER", "VENDOR", "ADMIN", "admin", "SUPERADMIN", "superadmin"]).optional(),
  portal: z.enum(["public", "admin"]).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const rawIdentifier = (parsed.data.identifier || parsed.data.email || "").trim();
    if (!rawIdentifier) {
      return NextResponse.json(
        { error: "Email address or phone number is required" },
        { status: 400 }
      );
    }

    const { password, role } = parsed.data;
    const lowerIdentifier = rawIdentifier.toLowerCase();
    const digitsOnly = rawIdentifier.replace(/[^0-9]/g, "");

    const possibleQueries: any[] = [
      { email: { equals: lowerIdentifier, mode: "insensitive" } },
    ];

    if (digitsOnly.length >= 7) {
      const cleanedPhone = cleanPhoneNumber(rawIdentifier);
      const phoneCandidates = new Set<string>([rawIdentifier, `+${digitsOnly}`]);

      if (cleanedPhone) {
        phoneCandidates.add(cleanedPhone);
        const cleanedDigits = cleanedPhone.replace(/\D/g, "");
        if (cleanedDigits) {
          possibleQueries.push({
            email: { equals: `${cleanedDigits}@guest.campustrade.ng`, mode: "insensitive" },
          });
        }
      }

      if (digitsOnly.startsWith("234") && digitsOnly.length === 13) {
        phoneCandidates.add(`0${digitsOnly.slice(3)}`);
        phoneCandidates.add(`+${digitsOnly}`);
      } else if (digitsOnly.startsWith("2340") && digitsOnly.length === 14) {
        phoneCandidates.add(`0${digitsOnly.slice(4)}`);
        phoneCandidates.add(`+234${digitsOnly.slice(4)}`);
      } else if (digitsOnly.startsWith("0") && digitsOnly.length === 11) {
        phoneCandidates.add(`+234${digitsOnly.slice(1)}`);
        phoneCandidates.add(digitsOnly);
      } else if (digitsOnly.length === 10) {
        phoneCandidates.add(`+234${digitsOnly}`);
        phoneCandidates.add(`0${digitsOnly}`);
      }

      for (const phoneVal of Array.from(phoneCandidates)) {
        possibleQueries.push({ phone: phoneVal });
      }
      possibleQueries.push({
        email: { equals: `${digitsOnly}@guest.campustrade.ng`, mode: "insensitive" },
      });
    }

    // Look up candidate users matching the credentials (since email/role unique compound key allows multiple roles per email)
    const candidateUsers = await prisma.user.findMany({
      where: { OR: possibleQueries },
      include: {
        vendorProfile: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const isPortalAdmin =
      parsed.data.portal === "admin" ||
      role === "admin" ||
      role === "ADMIN" ||
      role === "superadmin" ||
      role === "SUPERADMIN";

    const matchedAdmins: typeof candidateUsers = [];
    const matchedNonAdmins: typeof candidateUsers = [];
    let hasOAuthOnlyAccount = false;

    for (const candidate of candidateUsers) {
      if (!candidate.passwordHash) {
        hasOAuthOnlyAccount = true;
        continue;
      }
      const isValid = await verifyPassword(password, candidate.passwordHash);
      if (isValid) {
        if (candidate.role === "ADMIN" || candidate.role === "SUPERADMIN") {
          matchedAdmins.push(candidate);
        } else {
          matchedNonAdmins.push(candidate);
        }
      }
    }

    let user: (typeof candidateUsers)[0] | null = null;

    if (isPortalAdmin) {
      user =
        matchedAdmins.find((c) => c.role === "SUPERADMIN") ||
        matchedAdmins[0] ||
        null;

      if (!user && matchedNonAdmins.length > 0) {
        return NextResponse.json(
          { error: "Access Denied: This portal is reserved for Administrator accounts." },
          { status: 403 }
        );
      }
    } else {
      if (role) {
        user =
          matchedNonAdmins.find((c) => c.role.toLowerCase() === role.toLowerCase()) ||
          null;
      }
      if (!user) {
        user =
          matchedNonAdmins.find((c) => c.emailVerified !== null) ||
          matchedNonAdmins[0] ||
          null;
      }

      if (!user && matchedAdmins.length > 0) {
        return NextResponse.json(
          {
            error: "Administrator accounts cannot sign in from the public website. Please use the Admin Portal.",
            isAdmin: true,
            adminLoginUrl: "/admin/login",
          },
          { status: 403 }
        );
      }
    }

    if (!user || !user.passwordHash) {
      if (
        candidateUsers.length > 0 &&
        hasOAuthOnlyAccount &&
        matchedAdmins.length === 0 &&
        matchedNonAdmins.length === 0
      ) {
        return NextResponse.json(
          {
            error:
              "This account was created with Google Sign-In and doesn't have a password yet. Please click 'Continue with Google' or use 'Forgot password?' to set one.",
            useGoogle: true,
          },
          { status: 401 }
        );
      }
      return NextResponse.json(
        { error: "Invalid email/phone or password" },
        { status: 401 }
      );
    }

    const requestUrl = new URL(request.url);
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || requestUrl.host;
    const proto = request.headers.get("x-forwarded-proto") || (requestUrl.protocol.replace(":", "") || "http");
    const origin = `${proto}://${host}`;

    // Automatically decipher destination according to the user's account role
    const isVendor = user.role === "VENDOR";
    const isAdmin = user.role === "ADMIN" || user.role === "SUPERADMIN";

    const defaultRedirect = isAdmin
      ? "/admin"
      : isVendor
      ? "/dashboard"
      : "/shop";

    // Email verification check on sign-in:
    // Only require verification if the account email has NOT been verified yet
    if (user.email && !user.email.endsWith("@guest.campustrade.ng") && !user.emailVerified) {
      await createAndSendVerificationEmail({
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        origin,
      }).catch((e) => {
        console.error("Verification dispatch error on login:", e);
        return null;
      });

      return NextResponse.json(
        {
          success: true,
          requiresVerification: true,
          email: user.email,
          role: user.role,
          message: "A 6-digit verification code has been dispatched to your email. Please enter it to complete sign-in.",
          redirectTo: `/auth/verify-email?email=${encodeURIComponent(user.email)}&redirect=${encodeURIComponent(defaultRedirect)}`,
        },
        { status: 200 }
      );
    }

    // Dispatch Welcome Email upon sign-in (safely deduplicated per user)
    if (user.email && !user.email.endsWith("@guest.campustrade.ng")) {
      sendWelcomeOnSignIn({
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        origin,
      }).catch((e) => console.error("Welcome email dispatch error:", e));
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      activeRole: user.role,
      email: user.email,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        vendorProfile: user.vendorProfile
          ? {
              id: user.vendorProfile.id,
              storeName: user.vendorProfile.storeName,
              slug: user.vendorProfile.slug,
              status: user.vendorProfile.status,
              sellerType: user.vendorProfile.sellerType,
            }
          : null,
      },
      redirectTo: defaultRedirect,
    });

    // Set secure HTTP-only cookie with extended 30-day session
    const isLocalHost = host.includes("localhost") || host.includes("127.0.0.1");
    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: !isLocalHost && (process.env.NODE_ENV === "production" || proto === "https"),
      sameSite: "lax",
      path: "/",
      maxAge: AUTH_COOKIE_MAX_AGE,
    });

    return response;
  } catch (error: any) {
    console.error("Login API error:", error);
    const errorMessage =
      error?.message?.includes("EMAXCONNSESSION") || error?.message?.includes("connection")
        ? "Database connection limit reached. Please try again in a few moments."
        : error?.message || "Something went wrong. Please try again later.";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
