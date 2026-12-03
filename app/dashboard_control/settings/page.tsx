"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { useSettings } from "@/contexts/settings-context";
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
  SocialLinks,
  areSiteSettingsEqual,
  mapSettingRecordsToSiteSettings,
  resolveSiteImageUrl,
  serializeSiteSettingsToBulkItems,
} from "@/config/site-settings";
import { siteSettingsService } from "@/services/site-settings.service";
import { MediaPickerModal } from "@/components/media/MediaPickerModal";
import { MediaFile, MediaFolder, MediaType } from "@/types/media";
import { ApiError } from "@/lib/api-client";
import type { ApiErrorResponse } from "@/types/api";
import type { SiteSettingResponse } from "@/types/site-settings";

type BooleanSettingKey =
  | "showTopUtilityBar"
  | "showTrustBadgesStrip"
  | "showVoucherStrip"
  | "maintenanceMode";

type ImageSettingKey = "logoUrl" | "faviconUrl" | "homepageBannerUrl";
type MediaPickerTarget = ImageSettingKey | "customValue";

interface SocialFieldConfig {
  key: keyof SocialLinks;
  label: string;
  placeholder: string;
  badge: string;
}

const SOCIAL_FIELDS: SocialFieldConfig[] = [
  {
    key: "facebook",
    label: "Facebook",
    placeholder: "https://facebook.com/hmongmall",
    badge: "FB",
  },
  {
    key: "instagram",
    label: "Instagram",
    placeholder: "https://instagram.com/hmongmall",
    badge: "IG",
  },
  {
    key: "tiktok",
    label: "TikTok",
    placeholder: "https://tiktok.com/@hmongmall",
    badge: "TT",
  },
  {
    key: "youtube",
    label: "YouTube",
    placeholder: "https://youtube.com/@hmongmall",
    badge: "YT",
  },
  {
    key: "zalo",
    label: "Zalo OA / Chat",
    placeholder: "https://zalo.me/0988888999",
    badge: "ZL",
  },
];

interface SectionToggleConfig {
  key: BooleanSettingKey;
  icon: string;
  title: string;
  location: string;
  description: string;
  dangerWhenOn?: boolean;
}

const HOMEPAGE_TOGGLES: SectionToggleConfig[] = [
  {
    key: "showTrustBadgesStrip",
    icon: "🛡️",
    title: "E-Commerce Trust Badges Strip",
    location: "Trang chủ • Ngay dưới Hero Banner",
    description:
      "Dải cam kết dịch vụ (Miễn phí vận chuyển, Đổi trả 7 ngày, 100% vải lanh dệt tay, Voucher độc quyền, Giao hàng toàn quốc).",
  },
  {
    key: "showVoucherStrip",
    icon: "🏷️",
    title: "Kho Mã Giảm Giá & Miễn Phí Vận Chuyển",
    location: "Trang chủ & Trang sản phẩm • #vouchers",
    description:
      "Dải thẻ mã giảm giá (VoucherStrip) cho phép khách lưu mã khuyến mãi trước khi mua sắm.",
  },
];

const HEADER_TOGGLES: SectionToggleConfig[] = [
  {
    key: "showTopUtilityBar",
    icon: "📣",
    title: "Top Utility Notification Bar",
    location: "Navbar • Thanh trên cùng toàn trang bán hàng",
    description:
      "Thanh thông báo khuyến mãi freeship và các lối tắt nhanh (Tra cứu đơn hàng, May đo, Thuê trang phục).",
  },
];

const SYSTEM_TOGGLES: SectionToggleConfig[] = [
  {
    key: "maintenanceMode",
    icon: "🛠️",
    title: "Chế Độ Bảo Trì Website (Maintenance Mode)",
    location: "Toàn bộ Storefront • Chỉ Admin có quyền bật/tắt",
    description:
      "Tạm đóng giao diện bán hàng để bảo trì/nâng cấp. Trang quản trị /dashboard_control và /login vẫn hoạt động để Admin mở lại.",
    dangerWhenOn: true,
  },
];

const VISIBILITY_TOGGLES: SectionToggleConfig[] = [...HOMEPAGE_TOGGLES, ...HEADER_TOGGLES];

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const data = error.response?.data as Partial<ApiErrorResponse> | undefined;
    return data?.message || data?.detail || error.message;
  }
  if (error instanceof Error) return error.message;
  return "Đã xảy ra lỗi khi đồng bộ cài đặt với máy chủ.";
}

function SettingToggleRow({
  item,
  isVisible,
  isChanged,
  onToggle,
}: {
  item: SectionToggleConfig;
  isVisible: boolean;
  isChanged: boolean;
  onToggle: (item: SectionToggleConfig) => void;
}) {
  const activeColor = item.dangerWhenOn ? "bg-rose-600" : "bg-amber-600";
  const activeBadge = item.dangerWhenOn
    ? "bg-rose-50 text-rose-700 border-rose-200"
    : "bg-emerald-50 text-emerald-700 border-emerald-200";

  return (
    <div
      className={`bg-white rounded-2xl p-5 border shadow-xs transition-all flex items-center justify-between gap-4 ${
        isChanged
          ? "border-amber-400 ring-2 ring-amber-100"
          : isVisible
            ? "border-stone-200"
            : "border-stone-200/70 bg-stone-50/70"
      }`}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-xl shrink-0">
          {item.icon}
        </div>

        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-stone-900">{item.title}</h3>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                isVisible ? activeBadge : "bg-stone-100 text-stone-500 border-stone-200"
              }`}
            >
              <span>{isVisible ? "●" : "○"}</span>
              <span>
                {item.dangerWhenOn
                  ? isVisible
                    ? "Đang bảo trì"
                    : "Đang hoạt động"
                  : isVisible
                    ? "Đang hiện"
                    : "Đang ẩn"}
              </span>
            </span>
            {isChanged && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                Chưa áp dụng
              </span>
            )}
          </div>

          <p className="text-xs text-stone-600 leading-relaxed">{item.description}</p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-stone-400">
            <span>{item.location}</span>
            <span>•</span>
            <code className="bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-mono">
              {item.key}
            </code>
          </div>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={isVisible}
        aria-label={`Bật tắt ${item.title}`}
        onClick={() => onToggle(item)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          isVisible ? activeColor : "bg-stone-300"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
            isVisible ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

interface ImageSettingFieldProps {
  settingKey: ImageSettingKey;
  title: string;
  description: string;
  value: string;
  defaultValue: string;
  isChanged: boolean;
  previewVariant: "square" | "banner";
  placeholder?: string;
  onChange: (nextUrl: string) => void;
  onOpenMediaPicker: () => void;
  extraAction?: {
    label: string;
    onClick: () => void;
  };
}

function ImageSettingField({
  settingKey,
  title,
  description,
  value,
  defaultValue,
  isChanged,
  previewVariant,
  placeholder = "Dán link ảnh trực tiếp (https://...) hoặc bấm Chọn từ Media",
  onChange,
  onOpenMediaPicker,
  extraAction,
}: ImageSettingFieldProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolvedSrc = resolveSiteImageUrl(value, defaultValue);
  const hasLoadError = Boolean(resolvedSrc) && failedSrc === resolvedSrc;

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 border bg-white transition-all space-y-3 ${
        isChanged ? "border-amber-400 ring-2 ring-amber-100" : "border-stone-200"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-stone-900">{title}</h3>
            <code className="bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-mono text-[10px]">
              {settingKey}
            </code>
            {isChanged && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                Chưa áp dụng
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500">{description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenMediaPicker}
            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            🖼️ Chọn từ Media
          </button>
          {extraAction && (
            <button
              type="button"
              onClick={extraAction.onClick}
              className="px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              {extraAction.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => onChange(defaultValue)}
            className="px-2.5 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 text-xs font-semibold transition-colors cursor-pointer"
          >
            ↺ Mặc định
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        {previewVariant === "square" ? (
          <div className="relative w-20 h-20 rounded-2xl border border-stone-200 bg-stone-100 overflow-hidden shrink-0 flex items-center justify-center">
            {resolvedSrc && !hasLoadError ? (
              <Image
                src={resolvedSrc}
                alt={title}
                fill
                unoptimized
                sizes="80px"
                onError={() => setFailedSrc(resolvedSrc)}
                className="object-cover"
              />
            ) : (
              <span className="text-[10px] text-stone-400 text-center px-1">
                {hasLoadError ? "Lỗi ảnh" : "Chưa có ảnh"}
              </span>
            )}
          </div>
        ) : (
          <div className="relative w-full sm:w-56 h-28 rounded-2xl border border-stone-200 bg-stone-100 overflow-hidden shrink-0 flex items-center justify-center">
            {resolvedSrc && !hasLoadError ? (
              <Image
                src={resolvedSrc}
                alt={title}
                fill
                unoptimized
                sizes="224px"
                onError={() => setFailedSrc(resolvedSrc)}
                className="object-cover"
              />
            ) : (
              <span className="text-xs text-stone-400">
                {hasLoadError ? "Không tải được ảnh banner" : "Chưa có ảnh banner"}
              </span>
            )}
          </div>
        )}

        <div className="flex-1 w-full space-y-1.5">
          <label className="block text-[11px] font-semibold text-stone-600">
            Đường dẫn ảnh (URL trực tiếp hoặc đường dẫn từ Media)
          </label>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono text-stone-800 focus:outline-none focus:border-amber-700"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400">
            <span className="truncate max-w-full">
              Đang hiển thị:{" "}
              <code className="text-stone-600">{resolvedSrc || "(Mặc định)"}</code>
            </span>
            {hasLoadError && (
              <span className="text-rose-600 font-semibold">
                ⚠️ Đường dẫn ảnh không tải được, vui lòng kiểm tra lại URL.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardSettingsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, isAdmin } = useAuth();
  const { settings, applyLocalSettings, refreshSettings, lastSyncedAt } = useSettings();

  const [savedSettings, setSavedSettings] = useState<SiteSettings>(settings);
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [dbRecords, setDbRecords] = useState<SiteSettingResponse[]>([]);
  const [isLoadingDb, setIsLoadingDb] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error" | "info"; text: string } | null>(
    null
  );

  // Form thêm biến cài đặt tùy chỉnh vào bảng site_settings
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newType, setNewType] = useState("STRING");
  const [newDesc, setNewDesc] = useState("");
  const [isMutatingCustom, setIsMutatingCustom] = useState(false);

  // Media Picker Modal cho các trường ảnh (Logo, Favicon, Homepage Banner, Custom value)
  const [mediaPickerTarget, setMediaPickerTarget] = useState<MediaPickerTarget | null>(null);

  const loadFromDatabase = useCallback(async () => {
    setIsLoadingDb(true);
    try {
      const records = await siteSettingsService.getAll({ limit: 200 });
      setDbRecords(records);
      const mapped = mapSettingRecordsToSiteSettings(records);
      setSavedSettings(mapped);
      setDraftSettings(mapped);
      applyLocalSettings(mapped);
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setIsLoadingDb(false);
    }
  }, [applyLocalSettings]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !isAdmin) {
      return;
    }

    let ignore = false;
    const initLoad = async () => {
      await Promise.resolve();
      if (!ignore) {
        await loadFromDatabase();
      }
    };

    void initLoad();
    return () => {
      ignore = true;
    };
  }, [authLoading, isAuthenticated, isAdmin, loadFromDatabase]);

  const hasUnsavedChanges = useMemo(
    () => !areSiteSettingsEqual(draftSettings, savedSettings),
    [draftSettings, savedSettings]
  );

  const enabledCount = VISIBILITY_TOGGLES.filter((item) => draftSettings[item.key]).length;
  const activeSocialCount = SOCIAL_FIELDS.filter(
    (field) => draftSettings.socialLinks[field.key].trim().length > 0
  ).length;
  const areSocialLinksChanged = SOCIAL_FIELDS.some(
    (field) => draftSettings.socialLinks[field.key] !== savedSettings.socialLinks[field.key]
  );

  const handleSelectMediaForSetting = (files: MediaFile[]) => {
    if (!mediaPickerTarget || files.length === 0) return;
    const selected = files[0];
    if (selected.media_type === MediaType.VIDEO) {
      setNotice({
        type: "error",
        text: "Vui lòng chọn tệp hình ảnh (không chọn video) cho cấu hình Logo / Favicon / Banner.",
      });
      return;
    }

    if (mediaPickerTarget === "customValue") {
      setNewValue(selected.url);
      setNotice({
        type: "info",
        text: `Đã lấy đường dẫn ảnh từ Media: ${selected.url}`,
      });
      return;
    }

    setDraftSettings((prev) => ({
      ...prev,
      [mediaPickerTarget]: selected.url,
    }));
    setNotice({
      type: "info",
      text: `Đã gắn ảnh từ Media (${selected.url}) vào bản nháp. Bấm "Apply Setting" để lưu và áp dụng.`,
    });
  };

  const handleToggle = (item: SectionToggleConfig) => {
    setDraftSettings((prev) => ({
      ...prev,
      [item.key]: !prev[item.key],
    }));
    setNotice({
      type: "info",
      text: `Đã thay đổi "${item.title}" trong bản nháp. Bấm "Apply Setting" để lưu vào DB và áp dụng ra website.`,
    });
  };

  const handleSetAllVisibility = (visible: boolean) => {
    setDraftSettings((prev) => ({
      ...prev,
      showTopUtilityBar: visible,
      showTrustBadgesStrip: visible,
      showVoucherStrip: visible,
    }));
    setNotice({
      type: "info",
      text: `Đã ${visible ? "bật" : "ẩn"} tất cả mục hiển thị trong bản nháp. Bấm "Apply Setting" để áp dụng.`,
    });
  };

  const handleResetDraftToDefaults = () => {
    setDraftSettings(DEFAULT_SITE_SETTINGS);
    setNotice({
      type: "info",
      text: 'Đã đưa bản nháp về giá trị mặc định. Bấm "Apply Setting" để ghi vào DB và áp dụng lên website.',
    });
  };

  const handleDiscardChanges = () => {
    setDraftSettings(savedSettings);
    setNotice({ type: "info", text: "Đã hủy các thay đổi chưa áp dụng." });
  };

  const handleApplySettings = async () => {
    setIsApplying(true);
    setNotice(null);
    try {
      const items = serializeSiteSettingsToBulkItems(draftSettings);
      await siteSettingsService.bulkUpsert({ items });

      const updatedRecords = await siteSettingsService.getAll({ limit: 200 });
      setDbRecords(updatedRecords);

      const synced = mapSettingRecordsToSiteSettings(updatedRecords);
      setSavedSettings(synced);
      setDraftSettings(synced);

      // Refresh SettingsContext + cache localStorage + BroadcastChannel tới các tab khác
      applyLocalSettings(synced);
      await refreshSettings();
      router.refresh();

      setNotice({
        type: "success",
        text: "Đã Apply Setting: cập nhật thành công vào DB và làm mới cấu hình áp dụng cho toàn website!",
      });
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setIsApplying(false);
    }
  };

  const handleAddCustomSetting = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedKey = newKey.trim();
    if (!cleanedKey) {
      setNotice({ type: "error", text: "Vui lòng nhập setting_key." });
      return;
    }
    setIsMutatingCustom(true);
    setNotice(null);
    try {
      await siteSettingsService.create({
        setting_key: cleanedKey,
        setting_value: newValue,
        setting_type: newType,
        description: newDesc.trim() || null,
      });
      setNewKey("");
      setNewValue("");
      setNewDesc("");
      await loadFromDatabase();
      await refreshSettings();
      setNotice({
        type: "success",
        text: `Đã thêm biến cài đặt "${cleanedKey}" vào DB và làm mới cấu hình.`,
      });
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setIsMutatingCustom(false);
    }
  };

  const handleDeleteCustomSetting = async (record: SiteSettingResponse) => {
    setIsMutatingCustom(true);
    setNotice(null);
    try {
      await siteSettingsService.deleteById(record.id);
      await loadFromDatabase();
      await refreshSettings();
      setNotice({
        type: "success",
        text: `Đã xóa biến "${record.setting_key}" khỏi DB.`,
      });
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setIsMutatingCustom(false);
    }
  };

  if (authLoading) {
    return (
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-4xl">
        <div className="bg-white rounded-2xl p-8 border border-stone-200 text-center text-sm text-stone-500">
          Đang kiểm tra quyền Quản trị viên...
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return (
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-2xl">
        <div className="bg-white rounded-3xl p-8 border border-rose-200 shadow-xs text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-2xl">
            🔒
          </div>
          <h1 className="text-xl font-serif font-black text-stone-900">
            Quyền Truy Cập Bị Từ Chối
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            Chỉ tài khoản <strong>Quản trị viên (ROLE_ADMIN)</strong> mới được phép xem và thay
            đổi biến cài đặt trang web (<code className="font-mono">site_settings</code>).
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            {!isAuthenticated && (
              <Link
                href="/login"
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-bold transition-colors"
              >
                Đăng nhập Admin
              </Link>
            )}
            <Link
              href="/dashboard_control"
              className="px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors"
            >
              ← Quay lại Bảng Điều Khiển
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 max-w-4xl">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs text-stone-500 mb-1.5 font-medium">
            <Link href="/" className="hover:text-amber-800 transition-colors">
              Trang Chủ
            </Link>
            <span>/</span>
            <Link href="/dashboard_control" className="hover:text-amber-800 transition-colors">
              Bảng Điều Khiển
            </Link>
            <span>/</span>
            <span className="text-amber-900 font-bold">Settings</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-serif font-black text-stone-900 tracking-tight">
            Cài Đặt Giao Diện &amp; Hệ Thống
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Chỉnh sửa bản nháp các biến trong bảng{" "}
            <code className="bg-stone-200/70 px-1.5 py-0.5 rounded font-mono text-stone-700">
              site_settings
            </code>{" "}
            và bấm <strong>Apply Setting</strong> để lưu vào DB và áp dụng cho toàn website.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-amber-800 text-white text-xs font-bold shadow-xs transition-colors"
          >
            Xem Trang Chủ ↗
          </Link>
          <Link
            href="/dashboard_control"
            className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shadow-xs transition-colors"
          >
            ← Bảng Điều Khiển
          </Link>
        </div>
      </div>

      {/* Thanh Apply Setting & Trạng thái đồng bộ DB */}
      <div className="sticky top-18 z-30 bg-white/95 backdrop-blur-sm rounded-2xl p-4 border border-stone-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold">
            Hiển thị {enabledCount}/{VISIBILITY_TOGGLES.length} mục
          </span>
          {hasUnsavedChanges ? (
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 font-bold">
              ● Có thay đổi chưa áp dụng
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
              ✓ Đã đồng bộ DB
            </span>
          )}
          {lastSyncedAt && (
            <span className="text-[11px] text-stone-400">
              Cập nhật lúc {new Date(lastSyncedAt).toLocaleTimeString("vi-VN")}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isLoadingDb || isApplying}
            onClick={() => void loadFromDatabase()}
            className="px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold cursor-pointer transition-colors disabled:opacity-50"
          >
            {isLoadingDb ? "Đang tải..." : "↻ Tải lại từ DB"}
          </button>
          {hasUnsavedChanges && (
            <button
              type="button"
              disabled={isApplying}
              onClick={handleDiscardChanges}
              className="px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700 font-semibold cursor-pointer transition-colors disabled:opacity-50"
            >
              Hủy thay đổi
            </button>
          )}
          <button
            type="button"
            disabled={isApplying || isLoadingDb}
            onClick={() => void handleApplySettings()}
            className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-extrabold shadow-xs cursor-pointer transition-colors disabled:opacity-60"
          >
            {isApplying ? "Đang Apply Setting..." : "✓ Apply Setting"}
          </button>
        </div>
      </div>

      {/* Thông báo trạng thái */}
      {notice && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-semibold border ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : notice.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-800"
                : "bg-amber-50 border-amber-200 text-amber-900"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Thao tác nhanh bản nháp */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-stone-600 font-medium">
          Thao tác nhanh trên bản nháp giao diện:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSetAllVisibility(true)}
            className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold cursor-pointer transition-colors"
          >
            Bật tất cả
          </button>
          <button
            type="button"
            onClick={() => handleSetAllVisibility(false)}
            className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 font-semibold cursor-pointer transition-colors"
          >
            Ẩn tất cả
          </button>
          <button
            type="button"
            onClick={handleResetDraftToDefaults}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 font-semibold cursor-pointer transition-colors"
          >
            Khôi phục mặc định
          </button>
        </div>
      </div>

      {/* Khu vực Chế độ hệ thống & Bảo trì */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <div>
            <h2 className="text-base font-serif font-black text-stone-900">
              Trạng Thái Vận Hành Website
            </h2>
            <p className="text-xs text-stone-500">
              Kiểm soát trạng thái mở bán hoặc tạm đóng bảo trì toàn trang bán hàng
            </p>
          </div>
          <span
            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
              draftSettings.maintenanceMode
                ? "bg-rose-100 text-rose-800"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {draftSettings.maintenanceMode ? "Đang chọn Bảo trì" : "Đang hoạt động"}
          </span>
        </div>

        <div className="space-y-3">
          {SYSTEM_TOGGLES.map((item) => (
            <SettingToggleRow
              key={item.key}
              item={item}
              isVisible={draftSettings[item.key]}
              isChanged={draftSettings[item.key] !== savedSettings[item.key]}
              onToggle={handleToggle}
            />
          ))}
        </div>
      </section>

      {/* Khu vực Website Name, Logo & Favicon */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <div>
            <h2 className="text-base font-serif font-black text-stone-900">
              Website Name, Logo &amp; Favicon
            </h2>
            <p className="text-xs text-stone-500">
              Tên website hiển thị trên tab trình duyệt, ảnh Logo và biểu tượng Favicon (hỗ trợ dán link trực tiếp hoặc chọn từ Media)
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-100 border border-stone-200 text-xs">
            <Image
              src={resolveSiteImageUrl(draftSettings.faviconUrl, DEFAULT_SITE_SETTINGS.faviconUrl)}
              alt="Tab Preview"
              width={16}
              height={16}
              unoptimized
              className="w-4 h-4 rounded-xs object-cover"
            />
            <span className="font-semibold text-stone-700 max-w-36 truncate">
              {draftSettings.websiteName.trim() || DEFAULT_SITE_SETTINGS.websiteName}
            </span>
          </div>
        </div>

        <div
          className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all space-y-2 ${
            draftSettings.websiteName !== savedSettings.websiteName
              ? "border-amber-400 ring-2 ring-amber-100"
              : "border-stone-200"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label htmlFor="websiteNameInput" className="text-sm font-bold text-stone-900">
                Website Name
              </label>
              <code className="bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-mono text-[10px]">
                websiteName
              </code>
              {draftSettings.websiteName !== savedSettings.websiteName && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  Chưa áp dụng
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                setDraftSettings((prev) => ({
                  ...prev,
                  websiteName: DEFAULT_SITE_SETTINGS.websiteName,
                }))
              }
              className="px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 text-xs font-semibold cursor-pointer"
            >
              ↺ Mặc định
            </button>
          </div>
          <input
            id="websiteNameInput"
            type="text"
            value={draftSettings.websiteName}
            onChange={(e) =>
              setDraftSettings((prev) => ({ ...prev, websiteName: e.target.value }))
            }
            placeholder="Ví dụ: HMONG.MALL"
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-amber-700"
          />
          <p className="text-[11px] text-stone-500">
            Hiển thị trên thanh tiêu đề trình duyệt, logo đầu trang và chân trang website.
          </p>
        </div>

        <ImageSettingField
          settingKey="logoUrl"
          title="Logo Website"
          description="Ảnh đại diện thương hiệu hiển thị trên Navbar, Footer và các trang Đăng nhập / Quản trị."
          value={draftSettings.logoUrl}
          defaultValue={DEFAULT_SITE_SETTINGS.logoUrl}
          isChanged={draftSettings.logoUrl !== savedSettings.logoUrl}
          previewVariant="square"
          onChange={(nextUrl) =>
            setDraftSettings((prev) => ({ ...prev, logoUrl: nextUrl }))
          }
          onOpenMediaPicker={() => setMediaPickerTarget("logoUrl")}
        />

        <ImageSettingField
          settingKey="faviconUrl"
          title="Logo Favicon"
          description="Biểu tượng nhỏ (favicon) hiển thị trên tab trình duyệt và bookmark."
          value={draftSettings.faviconUrl}
          defaultValue={DEFAULT_SITE_SETTINGS.faviconUrl}
          isChanged={draftSettings.faviconUrl !== savedSettings.faviconUrl}
          previewVariant="square"
          onChange={(nextUrl) =>
            setDraftSettings((prev) => ({ ...prev, faviconUrl: nextUrl }))
          }
          onOpenMediaPicker={() => setMediaPickerTarget("faviconUrl")}
          extraAction={{
            label: "Dùng ảnh Logo",
            onClick: () =>
              setDraftSettings((prev) => ({ ...prev, faviconUrl: prev.logoUrl })),
          }}
        />
      </section>

      {/* Khu vực HomePage setting */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <div>
            <h2 className="text-base font-serif font-black text-stone-900">HomePage setting</h2>
            <p className="text-xs text-stone-500">
              Banner chính và các thành phần hiển thị trực tiếp trên Trang chủ cửa hàng
            </p>
          </div>
          <span className="text-[11px] font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full">
            {HOMEPAGE_TOGGLES.filter((item) => draftSettings[item.key]).length}/
            {HOMEPAGE_TOGGLES.length} đang bật
          </span>
        </div>

        <ImageSettingField
          settingKey="homepageBannerUrl"
          title="Homepage Banner"
          description="Ảnh nền Banner chính ở đầu Trang chủ (khuyến nghị tỷ lệ ngang 16:9 hoặc 21:9, dán link trực tiếp hoặc chọn từ Media)."
          value={draftSettings.homepageBannerUrl}
          defaultValue={DEFAULT_SITE_SETTINGS.homepageBannerUrl}
          isChanged={draftSettings.homepageBannerUrl !== savedSettings.homepageBannerUrl}
          previewVariant="banner"
          onChange={(nextUrl) =>
            setDraftSettings((prev) => ({ ...prev, homepageBannerUrl: nextUrl }))
          }
          onOpenMediaPicker={() => setMediaPickerTarget("homepageBannerUrl")}
        />

        <div className="space-y-3">
          {HOMEPAGE_TOGGLES.map((item) => (
            <SettingToggleRow
              key={item.key}
              item={item}
              isVisible={draftSettings[item.key]}
              isChanged={draftSettings[item.key] !== savedSettings[item.key]}
              onToggle={handleToggle}
            />
          ))}
        </div>
      </section>

      {/* Khu vực Header & Navbar setting */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <div>
            <h2 className="text-base font-serif font-black text-stone-900">
              Header &amp; Navbar setting
            </h2>
            <p className="text-xs text-stone-500">
              Các thành phần trên thanh điều hướng xuất hiện ở đầu các trang bán hàng
            </p>
          </div>
          <span className="text-[11px] font-bold text-stone-700 bg-stone-200 px-2.5 py-0.5 rounded-full">
            {HEADER_TOGGLES.filter((item) => draftSettings[item.key]).length}/
            {HEADER_TOGGLES.length} đang bật
          </span>
        </div>

        <div className="space-y-3">
          {HEADER_TOGGLES.map((item) => (
            <SettingToggleRow
              key={item.key}
              item={item}
              isVisible={draftSettings[item.key]}
              isChanged={draftSettings[item.key] !== savedSettings[item.key]}
              onToggle={handleToggle}
            />
          ))}
        </div>
      </section>

      {/* Khu vực Liên Kết Mạng Xã Hội (Social Links) */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-serif font-black text-stone-900">
                Social Links (Mạng Xã Hội)
              </h2>
              <code className="bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-mono text-[10px]">
                socialLinks
              </code>
              {areSocialLinksChanged && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  Chưa áp dụng
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500">
              Cấu hình đường dẫn các kênh mạng xã hội hiển thị ở Footer website (để trống nếu muốn ẩn)
            </p>
          </div>
          <span className="text-[11px] font-bold text-stone-700 bg-stone-200 px-2.5 py-0.5 rounded-full">
            {activeSocialCount}/{SOCIAL_FIELDS.length} đã gắn
          </span>
        </div>

        <div
          className={`bg-white rounded-3xl p-6 border shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs ${
            areSocialLinksChanged ? "border-amber-400 ring-2 ring-amber-100" : "border-stone-200"
          }`}
        >
          {SOCIAL_FIELDS.map((field) => (
            <div key={field.key}>
              <label className="flex items-center gap-1.5 text-stone-700 font-bold mb-1">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-stone-900 text-amber-400 text-[9px] font-black">
                  {field.badge}
                </span>
                <span>{field.label}</span>
              </label>
              <input
                type="url"
                value={draftSettings.socialLinks[field.key]}
                onChange={(e) =>
                  setDraftSettings((prev) => ({
                    ...prev,
                    socialLinks: {
                      ...prev.socialLinks,
                      [field.key]: e.target.value,
                    },
                  }))
                }
                placeholder={field.placeholder}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-700"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Khu vực Cấu Hình Thông Tin Cửa Hàng */}
      <section className="space-y-3 pt-2">
        <div className="border-b border-stone-200 pb-2">
          <h2 className="text-base font-serif font-black text-stone-900">
            Thông Tin Thương Hiệu &amp; Thanh Toán
          </h2>
          <p className="text-xs text-stone-500">
            Cấu hình thông tin sàn Hmong.Mall và tài khoản ngân hàng nhận tiền cọc may đo
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4 text-xs">
          <div>
            <label className="block text-stone-700 font-bold mb-1">Tên sàn thương mại</label>
            <input
              type="text"
              value={draftSettings.storeName}
              onChange={(e) =>
                setDraftSettings((prev) => ({ ...prev, storeName: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-bold mb-1">Hotline CSKH / May đo</label>
              <input
                type="text"
                value={draftSettings.hotline}
                onChange={(e) =>
                  setDraftSettings((prev) => ({ ...prev, hotline: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-700"
              />
            </div>
            <div>
              <label className="block text-stone-700 font-bold mb-1">Địa chỉ xưởng Sa Pa</label>
              <input
                type="text"
                value={draftSettings.address}
                onChange={(e) =>
                  setDraftSettings((prev) => ({ ...prev, address: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-stone-700 font-bold mb-1">
              Tài khoản ngân hàng nhận cọc may đo / thuê đồ
            </label>
            <input
              type="text"
              value={draftSettings.bankAccount}
              onChange={(e) =>
                setDraftSettings((prev) => ({ ...prev, bankAccount: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-700"
            />
          </div>

          <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-stone-500">
              Nhấn <strong>Apply Setting</strong> để ghi toàn bộ cấu hình vào bảng{" "}
              <code className="font-mono">site_settings</code> và làm mới website.
            </span>
            <button
              type="button"
              disabled={isApplying || isLoadingDb}
              onClick={() => void handleApplySettings()}
              className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold shadow-xs cursor-pointer disabled:opacity-60"
            >
              {isApplying ? "Đang Apply Setting..." : "Apply Setting"}
            </button>
          </div>
        </div>
      </section>

      {/* Khu vực Quản lý trực tiếp bảng site_settings (Thêm / Xóa biến tùy chỉnh) */}
      <section className="space-y-3 pt-2">
        <div className="border-b border-stone-200 pb-2">
          <h2 className="text-base font-serif font-black text-stone-900">
            Biến Cài Đặt Trong Database (<code className="font-mono text-sm">site_settings</code>)
          </h2>
          <p className="text-xs text-stone-500">
            Xem các bản ghi đang lưu trong DB ({dbRecords.length} biến) hoặc thêm/xóa biến mở rộng
          </p>
        </div>

        <form
          onSubmit={handleAddCustomSetting}
          className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="setting_key (vd: promoText)"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-700"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="setting_value (hoặc chọn ảnh Media)"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-700"
              />
              <button
                type="button"
                onClick={() => setMediaPickerTarget("customValue")}
                title="Chọn đường dẫn ảnh từ thư viện Media"
                className="px-2.5 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-amber-50 hover:border-amber-400 text-stone-700 font-semibold shrink-0 cursor-pointer transition-colors"
              >
                🖼️ Media
              </button>
            </div>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-amber-700"
            >
              <option value="STRING">STRING</option>
              <option value="BOOLEAN">BOOLEAN</option>
              <option value="NUMBER">NUMBER</option>
              <option value="JSON">JSON</option>
              <option value="TEXT">TEXT</option>
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Mô tả ý nghĩa biến cài đặt (tùy chọn)"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-700"
            />
            <button
              type="submit"
              disabled={isMutatingCustom}
              className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              + Thêm biến
            </button>
          </div>
        </form>

        {dbRecords.length > 0 && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600">
                <tr>
                  <th className="px-4 py-2.5 font-bold">Key</th>
                  <th className="px-4 py-2.5 font-bold">Value</th>
                  <th className="px-4 py-2.5 font-bold">Type</th>
                  <th className="px-4 py-2.5 font-bold">Cập nhật</th>
                  <th className="px-4 py-2.5 font-bold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {dbRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-2.5 font-mono font-semibold text-stone-900">
                      {record.setting_key}
                    </td>
                    <td className="px-4 py-2.5 text-stone-700 max-w-xs truncate">
                      {record.setting_value ?? "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-600 font-mono text-[10px]">
                        {record.setting_type || "STRING"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-stone-400">
                      {record.updated_at
                        ? new Date(record.updated_at).toLocaleString("vi-VN")
                        : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={isMutatingCustom}
                        onClick={() => void handleDeleteCustomSetting(record)}
                        className="px-2.5 py-1 rounded-lg text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal Chọn Ảnh Từ Thư Viện Media */}
      {mediaPickerTarget && (
        <MediaPickerModal
          isOpen={true}
          onClose={() => setMediaPickerTarget(null)}
          onSelect={handleSelectMediaForSetting}
          multiple={false}
          targetFolder={MediaFolder.BANNERS}
          title={
            mediaPickerTarget === "homepageBannerUrl"
              ? "Chọn ảnh Homepage Banner từ Media"
              : mediaPickerTarget === "logoUrl"
                ? "Chọn ảnh Logo Website từ Media"
                : mediaPickerTarget === "faviconUrl"
                  ? "Chọn ảnh Favicon từ Media"
                  : "Chọn tệp Media để lấy đường dẫn"
          }
        />
      )}
    </main>
  );
}
