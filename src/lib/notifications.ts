import { prisma } from "@/lib/prisma";
import { sendPushNotificationToUser } from "@/lib/web-push";
import { notificationService } from "@/lib/email/notification-service";

export interface CreateNotificationParams {
  userId: string;
  type: "CHAT_MESSAGE" | "ORDER_CREATED" | "ORDER_STATUS" | "ESCROW_RELEASED" | "SYSTEM";
  title: string;
  message: string;
  link?: string;
}

export async function createNotification(params: CreateNotificationParams) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        link: params.link || null,
      },
    });

    // Concurrently deliver native OS drop-down push notification to all vendor/user devices
    sendPushNotificationToUser(params.userId, {
      title: params.title,
      body: params.message,
      url: params.link,
      tag: params.type,
    }).catch((err) => {
      console.warn("[WebPush Device Dispatch Warning]:", err?.message || err);
    });

    return notification;
  } catch (error) {
    console.error("Failed to create notification:", error);
    return null;
  }
}

export interface SuperAdminNotificationParams {
  title: string;
  message: string;
  link?: string;
}

/**
 * Sends in-app and web-push notifications to all SUPERADMIN and ADMIN users.
 */
export async function notifyAllSuperAdmins(params: SuperAdminNotificationParams) {
  try {
    const superAdmins = await prisma.user.findMany({
      where: {
        role: { in: ["SUPERADMIN", "ADMIN"] },
      },
      select: { id: true, email: true, fullName: true },
    });

    if (superAdmins.length === 0) return [];

    const notifications = await Promise.all(
      superAdmins.map((admin) =>
        createNotification({
          userId: admin.id,
          type: "SYSTEM",
          title: params.title,
          message: params.message,
          link: params.link || "/admin/vendors",
        })
      )
    );

    return notifications.filter(Boolean);
  } catch (error) {
    console.error("Failed to notify superadmins in-app:", error);
    return [];
  }
}

export interface NewVendorNotificationParams {
  storeName: string;
  applicantName: string;
  sellerType: string;
  campusName?: string;
  hasKyc?: boolean;
  documentType?: string;
}

/**
 * Dispatches multi-channel alerts (In-App, Web Push, and Email) to EVERY superadmin
 * whenever a new vendor registers on the website.
 */
export async function notifySuperAdminsOfNewVendor(params: NewVendorNotificationParams) {
  const sellerTypeLabel = params.sellerType === "guest" ? "Guest Seller" : "Student Seller";
  const campusLabel = params.campusName ? ` on ${params.campusName}` : "";

  // 1. In-App Notification & Native Web-Push to all Superadmins & Admins
  const inAppPromise = notifyAllSuperAdmins({
    title: `New Vendor Registered: ${params.storeName}`,
    message: `${params.applicantName} just registered a new ${sellerTypeLabel} store "${params.storeName}"${campusLabel}. Review and approve in admin portal.`,
    link: "/admin/vendors",
  }).catch((err) => {
    console.error("[SuperAdmin In-App Alert Error]:", err);
  });

  // 2 & 3. Email Notifications to all Superadmins & Admins (sequential to stay within Resend's 2 req/s rate limit)
  const emailDispatchPromise = (async () => {
    try {
      await notificationService.notifyAdminNewVendor({
        storeName: params.storeName,
        applicantName: params.applicantName,
        sellerType: params.sellerType,
        campusName: params.campusName,
      });
    } catch (err) {
      console.error("[SuperAdmin Email Dispatch Error]:", err);
    }

    if (params.hasKyc) {
      try {
        await new Promise((r) => setTimeout(r, 550));
        await notificationService.notifyAdminKycSubmitted({
          storeName: params.storeName,
          vendorName: params.applicantName,
          documentType: params.documentType || "Verification Document",
        });
      } catch (err) {
        console.error("[SuperAdmin KYC Alert Error]:", err);
      }
    }
  })();

  await Promise.allSettled([inAppPromise, emailDispatchPromise]);
}

const CHAT_EMAIL_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes per conversation+recipient

export interface DispatchChatMessageParams {
  conversationId: string;
  recipientUserId: string;
  senderName: string;
  messageContent: string;
  productTitle?: string | null;
  link: string;
}

/**
 * Sends in-app + web push notification and an email alert telling the recipient
 * to check their chat (with a 10-minute per-conversation cooldown to avoid flooding).
 */
export async function dispatchChatMessageNotification(params: DispatchChatMessageParams) {
  const cleanPreview = params.messageContent.trim().slice(0, 160);

  const inAppPromise = createNotification({
    userId: params.recipientUserId,
    type: "CHAT_MESSAGE",
    title: `Message from ${params.senderName}`,
    message: cleanPreview.slice(0, 100),
    link: params.link,
  }).catch((err) => {
    console.error("Chat in-app notification error:", err);
  });

  const emailPromise = (async () => {
    try {
      const recipient = await prisma.user.findUnique({
        where: { id: params.recipientUserId },
        select: { email: true, fullName: true },
      });

      const recipientEmail = recipient?.email?.trim().toLowerCase();
      if (!recipientEmail || !recipientEmail.includes("@") || recipientEmail.endsWith("@guest.campustrade.ng")) {
        return;
      }

      const cooldownKey = `chat_email_cooldown:${params.conversationId}:${params.recipientUserId}`;
      const existing = await prisma.siteSetting.findUnique({
        where: { key: cooldownKey },
      });

      const lastSentMs = existing ? Number(existing.value || 0) : 0;
      if (lastSentMs && Date.now() - lastSentMs < CHAT_EMAIL_COOLDOWN_MS) {
        return;
      }

      await prisma.siteSetting.upsert({
        where: { key: cooldownKey },
        create: { key: cooldownKey, value: String(Date.now()) },
        update: { value: String(Date.now()) },
      });

      await notificationService.notifyChatMessage({
        email: recipientEmail,
        recipientName: recipient?.fullName || "Campus Member",
        senderName: params.senderName,
        messagePreview: cleanPreview,
        productTitle: params.productTitle || undefined,
        chatUrl: params.link,
      });
    } catch (err) {
      console.error("Chat email notification error:", err);
    }
  })();

  await Promise.allSettled([inAppPromise, emailPromise]);
}
