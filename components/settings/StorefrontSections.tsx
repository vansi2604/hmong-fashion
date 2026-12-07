"use client";

import React from "react";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/config/site-settings";
import { ImageSettingField } from "./ImageSettingField";
import { SettingToggleRow } from "./SettingToggleRow";
import {
  HEADER_TOGGLES,
  HOMEPAGE_TOGGLES,
  SYSTEM_TOGGLES,
  type MediaPickerTarget,
  type SectionToggleConfig,
} from "./settings-ui.config";

interface StorefrontSectionsProps {
  draftSettings: SiteSettings;
  savedSettings: SiteSettings;
  onToggle: (item: SectionToggleConfig) => void;
  onChangeBannerUrl: (nextUrl: string) => void;
  onOpenMediaPicker: (target: MediaPickerTarget) => void;
}

export function StorefrontSections({
  draftSettings,
  savedSettings,
  onToggle,
  onChangeBannerUrl,
  onOpenMediaPicker,
}: StorefrontSectionsProps) {
  return (
    <>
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
              onToggle={onToggle}
            />
          ))}
        </div>
      </section>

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
          onChange={onChangeBannerUrl}
          onOpenMediaPicker={() => onOpenMediaPicker("homepageBannerUrl")}
        />

        <div className="space-y-3">
          {HOMEPAGE_TOGGLES.map((item) => (
            <SettingToggleRow
              key={item.key}
              item={item}
              isVisible={draftSettings[item.key]}
              isChanged={draftSettings[item.key] !== savedSettings[item.key]}
              onToggle={onToggle}
            />
          ))}
        </div>
      </section>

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
              onToggle={onToggle}
            />
          ))}
        </div>
      </section>
    </>
  );
}
