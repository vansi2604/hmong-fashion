import { getImageUrl } from "@/lib/api-client";
import type { SiteSettingCreatePayload, SiteSettingResponse } from "@/types/site-settings";

export interface SocialLinks {
  facebook: string;
  instagram: string;
  tiktok: string;
  youtube: string;
  zalo: string;
}

export const DEFAULT_SOCIAL_LINKS: SocialLinks = {
  facebook: "",
  instagram: "",
  tiktok: "",
  youtube: "",
  zalo: "",
};

export const DEFAULT_SEARCH_SUGGESTIONS: string[] = [
  "Áo khoác thổ cẩm",
  "Khăn batik sáp ong",
  "Đầm linen cách tân",
  "Vòng bạc Hmong",
  "May đo bản Tả Van",
];

/**
 * Cấu hình tập trung các biến cài đặt giao diện & hệ thống của cửa hàng.
 * Các biến này được đồng bộ với bảng `site_settings` ở Backend khi Admin bấm "Apply Setting".
 */
export interface SiteSettings {
  /** Bật / tắt thanh thông báo tiện ích trên cùng (Top Utility Notification Bar) */
  showTopUtilityBar: boolean;
  /** Bật / tắt dòng gợi ý từ khóa tìm kiếm nhanh (Gợi ý & Từ khóa nổi bật) */
  showSearchSuggestions: boolean;
  /** Bật / tắt dải cam kết dịch vụ dưới Hero Banner (E-Commerce Trust Badges Strip) */
  showTrustBadgesStrip: boolean;
  /** Bật / tắt khối Kho Mã Giảm Giá & Miễn Phí Vận Chuyển (VoucherStrip) */
  showVoucherStrip: boolean;
  /** Chế độ bảo trì trang bán hàng (chỉ Admin chủ động bật/tắt) */
  maintenanceMode: boolean;
  /** Tên website hiển thị trên tiêu đề tab trình duyệt & thương hiệu */
  websiteName: string;
  /** Tên sàn thương mại hiển thị */
  storeName: string;
  /** Hotline CSKH / May đo */
  hotline: string;
  /** Địa chỉ xưởng / cửa hàng */
  address: string;
  /** Tài khoản ngân hàng nhận cọc may đo / thuê đồ */
  bankAccount: string;
  /** Đường dẫn ảnh Logo website (link trực tiếp hoặc chọn từ Media) */
  logoUrl: string;
  /** Đường dẫn ảnh Favicon trên tab trình duyệt (link trực tiếp hoặc chọn từ Media) */
  faviconUrl: string;
  /** Đường dẫn ảnh Banner chính trang chủ (link trực tiếp hoặc chọn từ Media) */
  homepageBannerUrl: string;
  /** Danh sách liên kết mạng xã hội */
  socialLinks: SocialLinks;
  /** Danh sách từ khóa gợi ý tìm kiếm nhanh cho khách hàng */
  searchSuggestions: string[];
}

export const SITE_SETTINGS_STORAGE_KEY = "hmong_site_settings";
export const SITE_SETTINGS_CHANNEL_NAME = "hmong_site_settings_sync";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  showTopUtilityBar: true,
  showSearchSuggestions: true,
  showTrustBadgesStrip: true,
  showVoucherStrip: true,
  maintenanceMode: false,
  websiteName: "HMONG.MALL",
  storeName: "HMONG.MALL - Sàn Thời Trang & Thủ Công Hmong",
  hotline: "0988 888 999",
  address: "Bản Cát Cát, Sa Pa, Lào Cai",
  bankAccount: "MB Bank - 0988888999 - CTCP THOI TRANG HMOOB",
  logoUrl: "/images/logo.jpg",
  faviconUrl: "/images/logo.jpg",
  homepageBannerUrl:
    "https://images.unsplash.com/photo-1509319117193-57bab727e09d?auto=format&fit=crop&w=1600&q=80",
  socialLinks: { ...DEFAULT_SOCIAL_LINKS },
  searchSuggestions: [...DEFAULT_SEARCH_SUGGESTIONS],
};

export type BooleanSettingKey =
  | "showTopUtilityBar"
  | "showSearchSuggestions"
  | "showTrustBadgesStrip"
  | "showVoucherStrip"
  | "maintenanceMode";

export type ImageSettingKey = "logoUrl" | "faviconUrl" | "homepageBannerUrl";

export type StringSettingKey =
  | "websiteName"
  | "storeName"
  | "hotline"
  | "address"
  | "bankAccount"
  | ImageSettingKey;

export const SITE_SETTING_META: Record<
  keyof SiteSettings,
  { settingType: "BOOLEAN" | "STRING" | "JSON"; description: string }
> = {
  showTopUtilityBar: {
    settingType: "BOOLEAN",
    description: "Bật / tắt thanh thông báo tiện ích trên cùng (Top Utility Notification Bar)",
  },
  showSearchSuggestions: {
    settingType: "BOOLEAN",
    description: "Bật / tắt dòng gợi ý từ khóa tìm kiếm nhanh dưới thanh tìm kiếm",
  },
  showTrustBadgesStrip: {
    settingType: "BOOLEAN",
    description: "Bật / tắt dải cam kết dịch vụ dưới Hero Banner (E-Commerce Trust Badges Strip)",
  },
  showVoucherStrip: {
    settingType: "BOOLEAN",
    description: "Bật / tắt khối Kho Mã Giảm Giá & Miễn Phí Vận Chuyển (VoucherStrip)",
  },
  maintenanceMode: {
    settingType: "BOOLEAN",
    description: "Bật / tắt chế độ bảo trì trang bán hàng (Storefront Maintenance Mode)",
  },
  websiteName: {
    settingType: "STRING",
    description: "Tên website hiển thị trên tiêu đề tab trình duyệt và logo thương hiệu",
  },
  storeName: {
    settingType: "STRING",
    description: "Tên sàn thương mại hiển thị trên hệ thống",
  },
  hotline: {
    settingType: "STRING",
    description: "Hotline CSKH / tư vấn may đo",
  },
  address: {
    settingType: "STRING",
    description: "Địa chỉ xưởng / cửa hàng chính",
  },
  bankAccount: {
    settingType: "STRING",
    description: "Tài khoản ngân hàng nhận cọc may đo / thuê đồ",
  },
  logoUrl: {
    settingType: "STRING",
    description: "Đường dẫn ảnh Logo website (link trực tiếp hoặc đường dẫn từ Media)",
  },
  faviconUrl: {
    settingType: "STRING",
    description: "Đường dẫn ảnh Favicon hiển thị trên tab trình duyệt",
  },
  homepageBannerUrl: {
    settingType: "STRING",
    description: "Đường dẫn ảnh Banner chính trên Trang chủ",
  },
  socialLinks: {
    settingType: "JSON",
    description: "Liên kết mạng xã hội (Facebook, Instagram, TikTok, YouTube, Zalo)",
  },
  searchSuggestions: {
    settingType: "JSON",
    description: "Danh sách từ khóa gợi ý tìm kiếm nhanh trên thanh tìm kiếm",
  },
};

const ALL_SETTING_KEYS = Object.keys(SITE_SETTING_META) as Array<keyof SiteSettings>;

const SOCIAL_KEYS: Array<keyof SocialLinks> = [
  "facebook",
  "instagram",
  "tiktok",
  "youtube",
  "zalo",
];

function parseBooleanValue(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") return true;
    if (normalized === "false" || normalized === "0") return false;
  }
  return fallback;
}

export function parseSocialLinks(value: unknown): SocialLinks {
  let parsedObj: Record<string, unknown> | null = null;

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed) {
      try {
        const candidate: unknown = JSON.parse(trimmed);
        if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
          parsedObj = candidate as Record<string, unknown>;
        }
      } catch {
        parsedObj = null;
      }
    }
  } else if (value && typeof value === "object" && !Array.isArray(value)) {
    parsedObj = value as Record<string, unknown>;
  }

  const next: SocialLinks = { ...DEFAULT_SOCIAL_LINKS };
  if (!parsedObj) return next;

  for (const key of SOCIAL_KEYS) {
    const raw = parsedObj[key];
    if (typeof raw === "string") {
      next[key] = raw;
    }
  }
  return next;
}

/**
 * Chuẩn hóa đường dẫn ảnh cài đặt:
 * - Giữ nguyên URL tuyệt đối (http/https/data/blob) và ảnh tĩnh Next.js (/images/...)
 * - Tự động nối BACKEND_SERVER_URL cho đường dẫn media upload (/uploads/...)
 */
export function resolveSiteImageUrl(
  path: string | null | undefined,
  fallback = ""
): string {
  const trimmed = (path ?? "").trim();
  if (!trimmed) return fallback;
  if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith("/uploads/") || trimmed.startsWith("uploads/")) {
    return getImageUrl(trimmed);
  }
  if (trimmed.startsWith("/")) {
    return trimmed;
  }
  return getImageUrl(trimmed);
}

/**
 * Chuẩn hóa URL liên kết ngoài (thêm https:// nếu người dùng nhập thiếu protocol).
 */
export function normalizeExternalUrl(url: string | null | undefined): string {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function parseSearchSuggestions(value: unknown): string[] {
  let rawList: unknown[] | null = null;

  if (Array.isArray(value)) {
    rawList = value;
  } else if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          rawList = parsed;
        }
      } catch {
        rawList = null;
      }
    }
  }

  if (!rawList) return [...DEFAULT_SEARCH_SUGGESTIONS];

  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of rawList) {
    if (typeof item !== "string") continue;
    const trimmedItem = item.trim();
    if (!trimmedItem) continue;
    const lowered = trimmedItem.toLowerCase();
    if (seen.has(lowered)) continue;
    seen.add(lowered);
    cleaned.push(trimmedItem);
    if (cleaned.length >= 20) break;
  }
  return cleaned;
}

export function mergeSiteSettings(
  rawInput: Record<string, unknown> | Partial<SiteSettings> | null | undefined
): SiteSettings {
  const merged: SiteSettings = {
    ...DEFAULT_SITE_SETTINGS,
    socialLinks: { ...DEFAULT_SOCIAL_LINKS },
    searchSuggestions: [...DEFAULT_SEARCH_SUGGESTIONS],
  };
  if (!rawInput) return merged;

  for (const key of ALL_SETTING_KEYS) {
    if (!(key in rawInput) || rawInput[key] === undefined || rawInput[key] === null) {
      continue;
    }

    const meta = SITE_SETTING_META[key];
    const rawVal = rawInput[key];

    if (key === "socialLinks") {
      merged.socialLinks = parseSocialLinks(rawVal);
    } else if (key === "searchSuggestions") {
      merged.searchSuggestions = parseSearchSuggestions(rawVal);
    } else if (meta.settingType === "BOOLEAN") {
      const boolKey = key as BooleanSettingKey;
      merged[boolKey] = parseBooleanValue(rawVal, DEFAULT_SITE_SETTINGS[boolKey]);
    } else if (meta.settingType === "STRING" && typeof rawVal === "string") {
      merged[key as StringSettingKey] = rawVal;
    }
  }

  return merged;
}

export function mapSettingRecordsToSiteSettings(records: SiteSettingResponse[]): SiteSettings {
  const map: Record<string, unknown> = {};
  for (const item of records) {
    map[item.setting_key] = item.setting_value;
  }
  return mergeSiteSettings(map);
}

export function serializeSiteSettingsToBulkItems(
  settings: SiteSettings
): SiteSettingCreatePayload[] {
  return ALL_SETTING_KEYS.map((key) => {
    const meta = SITE_SETTING_META[key];
    const value = settings[key];
    let serializedValue: string;

    if (meta.settingType === "JSON") {
      serializedValue = JSON.stringify(value);
    } else if (typeof value === "boolean") {
      serializedValue = String(value);
    } else {
      serializedValue = String(value ?? "");
    }

    return {
      setting_key: key,
      setting_value: serializedValue,
      setting_type: meta.settingType,
      description: meta.description,
    };
  });
}

export function areSiteSettingsEqual(a: SiteSettings, b: SiteSettings): boolean {
  for (const key of ALL_SETTING_KEYS) {
    if (key === "socialLinks") {
      for (const socialKey of SOCIAL_KEYS) {
        if (a.socialLinks[socialKey] !== b.socialLinks[socialKey]) return false;
      }
    } else if (key === "searchSuggestions") {
      if (a.searchSuggestions.length !== b.searchSuggestions.length) return false;
      for (let i = 0; i < a.searchSuggestions.length; i += 1) {
        if (a.searchSuggestions[i] !== b.searchSuggestions[i]) return false;
      }
    } else if (a[key] !== b[key]) {
      return false;
    }
  }
  return true;
}

export function readStoredSiteSettings(): SiteSettings {
  if (typeof window === "undefined") {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const raw = localStorage.getItem(SITE_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_SETTINGS;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return mergeSiteSettings(parsed);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export function writeStoredSiteSettings(settings: SiteSettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SITE_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

export function clearStoredSiteSettings(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SITE_SETTINGS_STORAGE_KEY);
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}
