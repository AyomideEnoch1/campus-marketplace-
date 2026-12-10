"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Search,
  MessageCircle,
  MessageSquare,
  ExternalLink,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Star,
  Package,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  Truck,
  CreditCard,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatNGN, formatDate, buildWhatsAppUrl } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { ReviewFormModal } from "@/components/marketplace/ReviewFormModal";
import {
  FlutterwaveLockedModal,
  ExistingOrderPayload,
} from "@/components/marketplace/FlutterwaveLockedModal";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { useOrders, useInvalidateOrders } from "@/hooks/use-orders-query";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/react-query/query-keys";

interface OrderItemData {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  product: {
    id: string;
    title: string;
    images?: { url: string }[];
    slug?: string;
  };
  review?: {
    id: string;
    rating: number;
    status: string;
  } | null;
}

interface OrderData {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: string;
  deliveryMethod: string;
  deliveryAddress: string;
  meetupPoint?: {
    id: string;
    name: string;
    description: string | null;
  } | null;
  notes?: string | null;
  paid_at?: string | Date | null;
  escrow_status?: string | null;
  escrow_mode?: string | null;
  tx_ref?: string | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
  vendor: {
    id: string;
    storeName: string;
    slug: string;
    whatsapp?: string | null;
    sellerType?: string;
    isTrustedSeller?: boolean;
    isRegisteredBusiness?: boolean;
    campus?: {
      name: string;
      city: string;
    } | null;
  };
  items: OrderItemData[];
}

interface OrdersClientProps {
  initialOrders: OrderData[];
}

export function OrdersClient({ initialOrders }: OrdersClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const invalidateOrders = useInvalidateOrders();

  // Cached server-state for orders with background refetching
  const { data: ordersData, isFetching } = useOrders(initialOrders as any);
  const [localOrders, setLocalOrders] =
    React.useState<OrderData[]>(initialOrders);

  // Sync query data with local state when new orders arrive
  React.useEffect(() => {
    if (ordersData?.orders) {
      setLocalOrders(ordersData.orders as any);
    }
  }, [ordersData]);

  const orders = localOrders;
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedStatus, setSelectedStatus] = React.useState<string>("ALL");
  const [payingOrderId, setPayingOrderId] = React.useState<string | null>(null);
  const [paymentError, setPaymentError] = React.useState<string | null>(null);

  // Flutterwave Live Locked & Modal State (Dynamic Admin Controlled)
  const [lockedModalOpen, setLockedModalOpen] = React.useState(false);
  const [selectedLockedOrder, setSelectedLockedOrder] =
    React.useState<ExistingOrderPayload | null>(null);
  const { isFlutterwaveLocked } = usePlatformSettings();

  const handleCompletePayment = async (orderId: string) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (isFlutterwaveLocked && targetOrder) {
      setSelectedLockedOrder({
        orderId: targetOrder.id,
        orderNumber: targetOrder.orderNumber,
        totalAmount: targetOrder.totalAmount,
        vendorStoreName: targetOrder.vendor.storeName,
        vendorWhatsApp: targetOrder.vendor.whatsapp,
        deliveryAddress: targetOrder.deliveryAddress,
      });
      setLockedModalOpen(true);
      return;
    }

    try {
      setPayingOrderId(orderId);
      setPaymentError(null);
      const res = await fetch("/api/payments/pay-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to initiate payment");
      }
      if (data.paymentLink) {
        window.location.href = data.paymentLink;
      } else {
        throw new Error("No payment link returned from server");
      }
    } catch (err: any) {
      console.error("Payment error:", err);
      setPaymentError(
        err.message || "Failed to start payment. Please try again.",
      );
    } finally {
      setPayingOrderId(null);
    }
  };

  // Delete unpaid order state & handler
  const [deletingOrderId, setDeletingOrderId] = React.useState<string | null>(null);
  const [confirmDeleteOrder, setConfirmDeleteOrder] = React.useState<OrderData | null>(null);

  const handleDeleteOrder = async (orderId: string) => {
    setDeletingOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete order");
      }
      setLocalOrders((prev) => prev.filter((o) => o.id !== orderId));
      invalidateOrders();
      setConfirmDeleteOrder(null);
    } catch (err: any) {
      console.error("Delete order error:", err);
      alert(err.message || "Could not delete order. Please try again.");
    } finally {
      setDeletingOrderId(null);
    }
  };

  // Review modal state
  const [reviewModalData, setReviewModalData] = React.useState<{
    productId: string;
    orderItemId: string;
    productTitle: string;
    productImage?: string;
    sellerStoreName: string;
  } | null>(null);

  const unpaidOrdersCount = orders.filter(
    (o) =>
      !o.paid_at && o.escrow_status === "pending" && o.status !== "CANCELLED",
  ).length;

  const filteredOrders = React.useMemo(() => {
    return orders.filter((order) => {
      const isUnpaid =
        !order.paid_at &&
        order.escrow_status === "pending" &&
        order.status !== "CANCELLED";

      // Status filter
      if (selectedStatus === "UNPAID") {
        if (!isUnpaid) return false;
      } else if (selectedStatus === "PENDING") {
        if (order.status !== "PENDING" || isUnpaid) return false;
      } else if (selectedStatus !== "ALL" && order.status !== selectedStatus) {
        return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNumber = order.orderNumber.toLowerCase().includes(q);
        const matchesStore = order.vendor.storeName.toLowerCase().includes(q);
        const matchesProduct = order.items.some((item) =>
          item.product.title.toLowerCase().includes(q),
        );
        return matchesNumber || matchesStore || matchesProduct;
      }

      return true;
    });
  }, [orders, selectedStatus, searchQuery]);

  const handleReviewSuccess = () => {
    if (reviewModalData) {
      // Mark item as reviewed locally
      setLocalOrders((prev) =>
        prev.map((ord) => ({
          ...ord,
          items: ord.items.map((it) => {
            if (it.id === reviewModalData.orderItemId) {
              return {
                ...it,
                review: { id: "new", rating: 5, status: "PUBLISHED" },
              };
            }
            return it;
          }),
        })),
      );
    }
    setReviewModalData(null);
    invalidateOrders();
    queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
    router.refresh();
  };

  const getStatusBadge = (order: OrderData) => {
    const isUnpaid =
      !order.paid_at &&
      order.escrow_status === "pending" &&
      order.status !== "CANCELLED";

    if (isUnpaid) {
      return (
        <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-xs font-semibold flex items-center gap-1 shadow-2xs">
          <Clock className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
          Payment Pending
        </Badge>
      );
    }

    switch (order.status) {
      case "CONFIRMED":
        return (
          <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Confirmed
          </Badge>
        );
      case "DELIVERED":
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Delivered
          </Badge>
        );
      case "CANCELLED":
        return (
          <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-xs font-semibold flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" />
            Cancelled
          </Badge>
        );
      case "PENDING":
      default:
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs font-semibold flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Pending Vendor
          </Badge>
        );
    }
  };

  const statuses = [
    { label: "All Orders", value: "ALL", count: orders.length },
    ...(unpaidOrdersCount > 0
      ? [
          {
            label: "Payment Pending",
            value: "UNPAID",
            count: unpaidOrdersCount,
          },
        ]
      : []),
    {
      label: "Pending Vendor",
      value: "PENDING",
      count: orders.filter(
        (o) =>
          o.status === "PENDING" &&
          !(!o.paid_at && o.escrow_status === "pending"),
      ).length,
    },
    {
      label: "Confirmed",
      value: "CONFIRMED",
      count: orders.filter((o) => o.status === "CONFIRMED").length,
    },
    {
      label: "Delivered",
      value: "DELIVERED",
      count: orders.filter((o) => o.status === "DELIVERED").length,
    },
    {
      label: "Cancelled",
      value: "CANCELLED",
      count: orders.filter((o) => o.status === "CANCELLED").length,
    },
  ];

  return (
    <div className="min-h-screen bg-neutral-50/60 pb-20 pt-8 sm:pt-12">
      <div className="container mx-auto px-4 max-w-5xl space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-200/80">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
                My Orders
              </h1>
              <Badge variant="secondary" className="text-xs font-bold">
                {orders.length}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Track incoming orders, coordinate meetups with vendors, and leave
              verified reviews.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/shop">
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                Explore Marketplace &rarr;
              </Button>
            </Link>
          </div>
        </div>

        {/* Payment Error Alert */}
        {paymentError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{paymentError}</span>
            </div>
            <button
              onClick={() => setPaymentError(null)}
              className="text-rose-500 hover:text-rose-800 text-xs font-bold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-none">
            {statuses.map((s) => (
              <button
                key={s.value}
                onClick={() => setSelectedStatus(s.value)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                  selectedStatus === s.value
                    ? "bg-neutral-900 text-white shadow-sm"
                    : "bg-white text-neutral-600 border border-neutral-200/80 hover:bg-neutral-100"
                }`}
              >
                {s.label} ({s.count})
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Search by order #, store, item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs rounded-xl bg-white"
            />
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-neutral-200/80 p-12 text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-neutral-900">
                {searchQuery || selectedStatus !== "ALL"
                  ? "No matching orders found"
                  : "You haven't placed any campus orders yet"}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto">
                {searchQuery || selectedStatus !== "ALL"
                  ? "Try adjusting your search query or switching filters to see orders."
                  : "Explore thousands of products sold by student vendors right on your campus."}
              </p>
            </div>
            <div>
              <Link href="/shop">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">
                  Browse Campus Marketplace
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredOrders.map((order) => {
              const isUnpaid =
                !order.paid_at &&
                order.escrow_status === "pending" &&
                order.status !== "CANCELLED";

              const whatsappMsg = `Hi ${order.vendor.storeName}, regarding my ọjà order #${order.orderNumber} for ${formatNGN(order.totalAmount)}. Let's coordinate pickup/delivery at: ${order.deliveryAddress}.`;
              const whatsappUrl = buildWhatsAppUrl(order.vendor.whatsapp, whatsappMsg);

              const canReviewOrder =
                order.status === "CONFIRMED" || order.status === "DELIVERED";

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl border border-neutral-200/80 shadow-sm overflow-hidden divide-y divide-neutral-100 transition-shadow hover:shadow-md"
                >
                  {/* Order Top Meta */}
                  <div className="p-5 sm:p-6 bg-neutral-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono font-black text-sm sm:text-base text-neutral-950">
                          #{order.orderNumber}
                        </span>
                        {getStatusBadge(order)}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                          {formatDate(order.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 flex-wrap">
                          <span>
                            Vendor:{" "}
                            <strong className="text-neutral-900">
                              {order.vendor.storeName}
                            </strong>
                            {order.vendor.campus && (
                              <span className="text-neutral-400 ml-1">
                                ({order.vendor.campus.name})
                              </span>
                            )}
                          </span>
                          {order.vendor.sellerType === "guest" ? (
                            <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-[10px] px-1.5 py-0 font-bold">Non-Student Vendor</Badge>
                          ) : (
                            <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px] px-1.5 py-0 font-bold">
                              Student Vendor
                            </Badge>
                          )}
                          {order.vendor.isTrustedSeller && (
                            <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-[10px] px-1.5 py-0 font-bold">
                              Trusted
                            </Badge>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Complete Order / Pay Now Button */}
                      {isUnpaid && (
                        <Button
                          size="sm"
                          onClick={() => handleCompletePayment(order.id)}
                          disabled={payingOrderId === order.id}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl gap-1.5 shadow-sm shadow-emerald-600/30 cursor-pointer transition-all hover:scale-[1.02] border border-emerald-500"
                        >
                          {payingOrderId === order.id ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Opening Checkout...</span>
                            </>
                          ) : (
                            <>
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Complete Order &amp; Pay</span>
                            </>
                          )}
                        </Button>
                      )}

                      {/* Track My Item Button */}
                      <Link href={`/orders/track/${order.orderNumber}`}>
                        <Button
                          size="sm"
                          variant={isUnpaid ? "outline" : "default"}
                          className={
                            isUnpaid
                              ? "border-neutral-200 text-neutral-700 text-xs font-bold rounded-xl gap-1.5 hover:bg-neutral-100"
                              : "bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl gap-1.5 shadow-sm shadow-emerald-600/20 cursor-pointer transition-all hover:scale-[1.02]"
                          }
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Track My Item</span>
                        </Button>
                      </Link>

                      {whatsappUrl ? (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-xl transition-colors shadow-sm"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                          <span>Chat Vendor</span>
                        </a>
                      ) : (
                        <Link
                          href={`/messages?vendor=${order.vendor.slug || order.vendor.id}${order.items[0]?.productId ? `&product=${order.items[0].productId}` : ""}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold bg-neutral-100 hover:bg-neutral-200 text-neutral-800 px-3 py-2 rounded-xl border border-neutral-200/80 transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Chat Seller</span>
                        </Link>
                      )}

                      <Link href={`/order-success/${order.orderNumber}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs font-bold rounded-xl gap-1"
                        >
                          <span>Receipt</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      </Link>

                      {/* Delete Unpaid Order Button */}
                      {isUnpaid && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteOrder(order)}
                          disabled={deletingOrderId === order.id}
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-xl gap-1 border border-rose-200/70"
                          title="Delete this unpaid order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Delete</span>
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Payment Action Required Banner */}
                  {isUnpaid && (
                    <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-50/90 to-orange-50/90 border-b border-amber-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                          <CreditCard className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs sm:text-sm font-bold text-amber-950">
                              Order Placed &bull; Payment Incomplete
                            </h4>
                            <span className="text-[10px] uppercase tracking-wider bg-amber-200/80 text-amber-900 font-extrabold px-1.5 py-0.5 rounded-md">
                              Action Required
                            </span>
                          </div>
                          <p className="text-xs text-amber-800/90 leading-snug">
                            This order was placed without payment. Complete your
                            payment of{" "}
                            <strong>{formatNGN(order.totalAmount)}</strong> now
                            so the vendor can prepare your order under
                            Flutterwave Escrow protection.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                        <Button
                          onClick={() => setConfirmDeleteOrder(order)}
                          disabled={deletingOrderId === order.id}
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-100/70 text-xs font-bold rounded-xl gap-1.5 h-9 px-3 border border-rose-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Cancel &amp; Delete</span>
                        </Button>

                        <Button
                          onClick={() => handleCompletePayment(order.id)}
                          disabled={payingOrderId === order.id}
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md gap-1.5 flex-1 sm:flex-initial h-9 px-4"
                        >
                          {payingOrderId === order.id ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Opening Checkout...</span>
                            </>
                          ) : (
                            <>
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>
                                Pay {formatNGN(order.totalAmount)} Now &rarr;
                              </span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Items in this Order */}
                  <div className="p-5 sm:p-6 space-y-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                      Ordered Items ({order.items.length})
                    </span>

                    <div className="space-y-3">
                      {order.items.map((item) => {
                        const coverImg =
                          item.product.images?.[0]?.url ||
                          "/images/placeholder.png";

                        return (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-neutral-50/50 border border-neutral-100"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-14 h-14 rounded-xl bg-neutral-200 overflow-hidden relative shrink-0">
                                <Image
                                  src={coverImg}
                                  alt={item.product.title}
                                  fill
                                  sizes="56px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <p className="text-xs sm:text-sm font-bold text-neutral-900 line-clamp-1">
                                  {item.product.title}
                                </p>
                                <p className="text-xs text-neutral-500">
                                  Qty: {item.quantity} &times;{" "}
                                  {formatNGN(item.unitPrice)}
                                </p>
                              </div>
                            </div>

                            {/* Price, Track and Review action */}
                            <div className="flex items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-200/40">
                              <span className="font-extrabold text-xs sm:text-sm text-neutral-900 mr-1">
                                {formatNGN(item.unitPrice * item.quantity)}
                              </span>

                              {item.review ? (
                                <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[11px] font-bold flex items-center gap-1">
                                  <Star className="w-3 h-3 fill-amber-400" />
                                  Reviewed ({item.review.rating}&#9733;)
                                </Badge>
                              ) : canReviewOrder ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setReviewModalData({
                                      productId: item.productId,
                                      orderItemId: item.id,
                                      productTitle: item.product.title,
                                      productImage: coverImg,
                                      sellerStoreName: order.vendor.storeName,
                                    })
                                  }
                                  className="text-[11px] font-bold text-emerald-700 border-emerald-200 hover:bg-emerald-50 rounded-xl h-8 gap-1"
                                >
                                  <Star className="w-3 h-3 text-emerald-600" />
                                  Write Review
                                </Button>
                              ) : (
                                <span className="text-[10px] text-neutral-400">
                                  Review on delivery
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Order Footer with Fulfillment Details */}
                  <div className="p-4 sm:p-5 bg-neutral-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-neutral-600">
                        <MapPin className="w-4 h-4 text-neutral-400 shrink-0" />
                        <span>
                          Fulfillment:{" "}
                          <strong>
                            {order.deliveryMethod === "SAFE_MEETUP_POINT"
                              ? "Campus Safe Meetup Point"
                              : order.deliveryMethod}
                          </strong>{" "}
                          &mdash;{" "}
                          <span className="text-neutral-500">
                            {order.deliveryAddress}
                          </span>
                        </span>
                      </div>
                      {order.meetupPoint && (
                        <p className="text-[11px] text-purple-800 font-medium pl-6">
                          📍 Designated Safe Zone:{" "}
                          <strong>{order.meetupPoint.name}</strong>
                          {order.meetupPoint.description
                            ? ` (${order.meetupPoint.description})`
                            : ""}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <span className="text-neutral-400">Total:</span>
                      <span className="text-base font-black text-emerald-600">
                        {formatNGN(order.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Safe Meetup Reminder */}
        <div className="rounded-2xl bg-white border border-neutral-200/80 p-5 flex items-start gap-3.5 shadow-sm">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-neutral-600">
            <p className="font-bold text-neutral-900">
              Student Buyer Protection
            </p>
            <p>
              Coordinate campus pickups at designated university public zones.
              Once you inspect and receive your item, remember to submit a
              verified purchase review to help other students on campus.
            </p>
          </div>
        </div>
      </div>

      {/* Review Modal */}
      {reviewModalData && (
        <ReviewFormModal
          isOpen={true}
          productId={reviewModalData.productId}
          orderItemId={reviewModalData.orderItemId}
          productTitle={reviewModalData.productTitle}
          productImage={reviewModalData.productImage}
          sellerStoreName={reviewModalData.sellerStoreName}
          onClose={() => setReviewModalData(null)}
          onSuccess={handleReviewSuccess}
        />
      )}

      {/* Delete Unpaid Order Confirmation Modal */}
      {confirmDeleteOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-bold text-neutral-900">
                Delete Unpaid Order #{confirmDeleteOrder.orderNumber}?
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                This order was never paid for ({formatNGN(confirmDeleteOrder.totalAmount)}). Deleting it will restore the vendor&apos;s product inventory and permanently remove it from your orders history.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDeleteOrder(null)}
                disabled={Boolean(deletingOrderId)}
                className="rounded-xl text-xs font-bold"
              >
                Keep Order
              </Button>
              <Button
                size="sm"
                onClick={() => handleDeleteOrder(confirmDeleteOrder.id)}
                disabled={Boolean(deletingOrderId)}
                className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 shadow-sm shadow-rose-600/30"
              >
                {deletingOrderId === confirmDeleteOrder.id ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete Order</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Improvised Professional Modal when Flutterwave is clicked / locked */}
      <FlutterwaveLockedModal
        isOpen={lockedModalOpen}
        onClose={() => {
          setLockedModalOpen(false);
          setSelectedLockedOrder(null);
        }}
        existingOrder={selectedLockedOrder}
      />
    </div>
  );
}
