"use client";

import { ProfileContainer } from "@/containers/profile/ProfileContainer";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function ProfilePage() {
  const { t } = useLocale();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">{t("profile.title") || t("nav.myProfile")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("profile.subtitle")}
        </p>
      </div>
      <ProfileContainer />
    </div>
  );
}

