import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  CalendarCheck,
  CalendarPlus,
  Hourglass,
  Sparkles,
  PartyPopper,
  Users,
  UserSquare2,
  MessageCircleQuestion,
  ShoppingBag,
  Tags,
  PackageCheck,
  Ticket,
  Newspaper,
  FolderTree,
  MapPin,
  Star,
  Quote,
  LayoutTemplate,
  FileText,
  Image as ImageIcon,
  Search,
  Globe2,
  BarChart3,
  Bell,
  ShieldCheck,
  Settings,
  ScrollText,
  Mail,
  Clock,
  ClipboardList,
  Inbox,
  Contact,
  UserCog,
  Building2,
  Network,
  PanelBottom,
  Shuffle,
  Store,
  FileCode2,
  BellRing,
  Wallet,
} from "lucide-react";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: string;
  comingSoon?: boolean;
  // Which "new in the last 24 hours" count to show next to the label.
  badge?: "bookings" | "enquiries" | "homeLeads" | "awaitingPayment";
}

export interface AdminNavSection {
  title: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Bookings",
    items: [
      { label: "All Bookings", href: "/admin/bookings", icon: CalendarCheck, permission: "bookings:view", badge: "bookings" },
      { label: "Awaiting Payment", href: "/admin/bookings?view=awaiting", icon: Hourglass, permission: "bookings:view", badge: "awaitingPayment" },
      { label: "Create Offline Booking", href: "/admin/bookings/offline/new", icon: CalendarPlus, permission: "bookings:create" },
    ],
  },
  {
    title: "Enquiries",
    items: [{ label: "Enquiries", href: "/admin/crm/inquiries", icon: Contact, permission: "crm:view", badge: "enquiries" }],
  },
  {
    title: "Pujas",
    items: [
      { label: "All Pujas", href: "/admin/poojas", icon: Sparkles, permission: "poojas:view" },
      { label: "Pooja Categories", href: "/admin/pooja-categories", icon: FolderTree, permission: "poojas:view" },
      { label: "Samagri Templates", href: "/admin/samagri-templates", icon: ClipboardList, permission: "poojas:view" },
      { label: "Festival Pujas", href: "/admin/festivals", icon: PartyPopper, permission: "festivals:manage" },
      { label: "Muhurat Management", href: "/admin/muhurats", icon: Clock, permission: "poojas:manage" },
    ],
  },
  {
    title: "Pandits",
    items: [
      { label: "All Pandits", href: "/admin/pandits", icon: UserSquare2, permission: "pandits:view" },
      { label: "Pandit Applications", href: "/admin/pandit-applications", icon: MessageCircleQuestion, permission: "pandit_applications:manage" },
    ],
  },
  {
    title: "People",
    items: [
      { label: "Customers", href: "/admin/customers", icon: Users, permission: "customers:view" },
      { label: "Consultations", href: "/admin/consultations", icon: MessageCircleQuestion, permission: "consultations:manage" },
      { label: "Homepage Form Leads", href: "/admin/leads", icon: Inbox, permission: "consultations:manage", badge: "homeLeads" },
    ],
  },
  {
    title: "CRM",
    items: [
      { label: "Salespeople", href: "/admin/crm/salespeople", icon: UserCog, permission: "crm:manage" },
    ],
  },
  {
    title: "Ecommerce",
    items: [
      { label: "Products", href: "/admin/products", icon: ShoppingBag, permission: "ecommerce:manage" },
      { label: "Product Categories", href: "/admin/product-categories", icon: Tags, permission: "ecommerce:manage" },
      { label: "Orders", href: "/admin/orders", icon: PackageCheck, permission: "ecommerce:manage" },
      { label: "Coupons", href: "/admin/coupons", icon: Ticket, permission: "coupons:manage" },
      { label: "Coupon Usage & Analytics", href: "/admin/coupons/redemptions", icon: BarChart3, permission: "coupons:manage" },
    ],
  },
  {
    title: "Pandit Store",
    items: [
      { label: "Store Products", href: "/admin/store/products", icon: Store, permission: "ecommerce:manage" },
      { label: "Store Categories", href: "/admin/store/categories", icon: Tags, permission: "ecommerce:manage" },
      { label: "Store Orders", href: "/admin/store/orders", icon: PackageCheck, permission: "ecommerce:manage" },
      { label: "Partner Shops", href: "/admin/store/shops", icon: Building2, permission: "ecommerce:manage" },
    ],
  },
  {
    title: "Content",
    items: [
      { label: "Blogs", href: "/admin/blogs", icon: Newspaper, permission: "content:manage" },
      { label: "Blog Categories", href: "/admin/blog-categories", icon: FolderTree, permission: "content:manage" },
      { label: "Cities & Service Areas", href: "/admin/cities", icon: MapPin, permission: "settings:manage" },
      { label: "Reviews", href: "/admin/reviews", icon: Star, permission: "reviews:manage" },
      { label: "Testimonials", href: "/admin/testimonials", icon: Quote, permission: "reviews:manage" },
      { label: "Newsletter Subscribers", href: "/admin/newsletter", icon: Mail, permission: "content:manage" },
    ],
  },
  {
    title: "Website CMS",
    items: [
      { label: "Homepage CMS", href: "/admin/cms/homepage", icon: LayoutTemplate, permission: "cms:manage" },
      { label: "Pages CMS", href: "/admin/cms/pages", icon: FileText, permission: "cms:manage" },
      { label: "Team Members", href: "/admin/cms/team", icon: Users, permission: "cms:manage" },
      { label: "Media Library", href: "/admin/cms/media", icon: ImageIcon, permission: "media:manage" },
    ],
  },
  {
    title: "SEO",
    items: [
      { label: "SEO Manager", href: "/admin/seo", icon: Search, permission: "seo:manage" },
      { label: "Advanced SEO (City × Pooja)", href: "/admin/seo/advanced", icon: Globe2, permission: "seo:manage" },
    ],
  },
  {
    title: "SEO Management",
    items: [
      { label: "Overview", href: "/admin/seo-management", icon: LayoutDashboard, permission: "seo:manage" },
      { label: "Cities, Sectors & Societies", href: "/admin/seo-management/locations", icon: Building2, permission: "seo:manage" },
      { label: "SEO Pages", href: "/admin/seo-management/pages", icon: FileText, permission: "seo:manage" },
      { label: "Office Puja Pages", href: "/admin/seo-management/pages?pageType=office_location", icon: Store, permission: "seo:manage" },
      { label: "Page Content Settings", href: "/admin/seo-management/settings", icon: Settings, permission: "seo:manage" },
      { label: "Footer SEO Links", href: "/admin/seo-management/footer", icon: PanelBottom, permission: "seo:manage" },
      { label: "SEO Directory", href: "/admin/seo-management/directory", icon: Network, permission: "seo:manage" },
      { label: "Sitemap", href: "/admin/seo-management/sitemap", icon: FileCode2, permission: "seo:manage" },
      { label: "Redirects", href: "/admin/seo-management/redirects", icon: Shuffle, permission: "seo:manage" },
    ],
  },
  {
    title: "Insights",
    items: [
      { label: "Reports", href: "/admin/reports", icon: BarChart3, permission: "reports:view" },
      { label: "Collections & Settlements", href: "/admin/collections", icon: Wallet, permission: "finance:view" },
      { label: "Notifications", href: "/admin/notifications", icon: Bell },
      { label: "Push Notifications", href: "/admin/push", icon: BellRing, permission: "notifications:send" },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Roles & Permissions", href: "/admin/roles", icon: ShieldCheck, permission: "users:manage" },
      { label: "Website Settings", href: "/admin/settings", icon: Settings, permission: "settings:manage" },
      { label: "Audit Log", href: "/admin/audit-log", icon: ScrollText, permission: "audit:view" },
    ],
  },
];
