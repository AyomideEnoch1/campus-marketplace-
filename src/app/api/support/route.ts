export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCachedSiteCms } from "@/lib/db/queries";
import { sendEmailDirect } from "@/lib/email/sender";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const role = String(body?.role || "Buyer").trim();
    const topic = String(body?.topic || "General Enquiry").trim();
    const orderNumber = String(body?.orderNumber || "").trim();
    const message = String(body?.message || "").trim();

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!message || message.length < 10) {
      return NextResponse.json(
        { error: "Please provide a brief description of your issue (at least 10 characters)." },
        { status: 400 }
      );
    }

    if (message.length > 3000) {
      return NextResponse.json(
        { error: "Message is too long (maximum 3,000 characters)." },
        { status: 400 }
      );
    }

    const [session, cms] = await Promise.all([
      getSession().catch(() => null),
      getCachedSiteCms(),
    ]);

    const ticketRef = `SUP-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    // Record in ActivityLog so admins can always review support requests in /admin/activity
    await prisma.activityLog.create({
      data: {
        userId: session?.id || null,
        action: "SUPPORT_TICKET_SUBMITTED",
        entityType: "SupportTicket",
        entityId: ticketRef,
        metadataJson: JSON.stringify({
          ticketRef,
          name,
          email,
          role,
          topic,
          orderNumber: orderNumber || null,
          message,
        }),
      },
    });

    const supportInbox =
      cms.support_email ||
      process.env.ADMIN_SUPPORT_EMAIL ||
      "support@ojacampusmarketsquare.com";

    const subject = `[${ticketRef}] ${topic} — ${name}${
      orderNumber ? ` (Order ${orderNumber})` : ""
    }`;

    const textBody = [
      `New Help & Support Request (${ticketRef})`,
      `----------------------------------------`,
      `Name: ${name}`,
      `Email: ${email}`,
      `Account Type: ${role}`,
      `Topic: ${topic}`,
      orderNumber ? `Order Number: ${orderNumber}` : null,
      ``,
      `Message:`,
      message,
    ]
      .filter(Boolean)
      .join("\n");

    const htmlBody = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#111827;line-height:1.6;">
        <div style="padding:20px 24px;background:#0D1F18;color:#ffffff;">
          <p style="margin:0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#6ee7b7;">Help &amp; Support Ticket</p>
          <h2 style="margin:6px 0 0;font-size:20px;">${escapeHtml(ticketRef)} — ${escapeHtml(topic)}</h2>
        </div>
        <div style="padding:24px;border:1px solid #e5e7eb;border-top:none;">
          <p style="margin:0 0 8px;"><strong>From:</strong> ${escapeHtml(name)} (&lt;${escapeHtml(email)}&gt;)</p>
          <p style="margin:0 0 8px;"><strong>Role:</strong> ${escapeHtml(role)}</p>
          ${orderNumber ? `<p style="margin:0 0 8px;"><strong>Order Reference:</strong> ${escapeHtml(orderNumber)}</p>` : ""}
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;" />
          <p style="margin:0 0 8px;font-weight:700;">Message:</p>
          <p style="margin:0;white-space:pre-wrap;color:#374151;">${escapeHtml(message)}</p>
        </div>
      </div>
    `;

    // Fire-and-forget email delivery so user still gets ticket confirmation even if SMTP/Resend hiccups
    await sendEmailDirect({
      to: supportInbox,
      replyTo: email,
      subject,
      text: textBody,
      html: htmlBody,
    }).catch((err) => {
      console.warn("[Support API] Email delivery warning:", err);
    });

    return NextResponse.json({
      success: true,
      ticketRef,
      message: "Your support request has been received. Our team will respond shortly.",
    });
  } catch (error: any) {
    console.error("[Support API] Error:", error);
    return NextResponse.json(
      { error: "Unable to submit support request right now. Please try again." },
      { status: 500 }
    );
  }
}
