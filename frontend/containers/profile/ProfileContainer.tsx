"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useProfileStore } from "@/stores/profileStore";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useLocale } from "@/components/providers/LocaleProvider";
import { getApiErrorMessage } from "@/lib/api/client";
import { getRoleClassName } from "@/lib/statusStyles";
import countriesList from "@/lib/data/countries.json";

export function ProfileContainer() {
  const { user, login } = useAuth();
  const { toast } = useToast();
  const { t } = useLocale();

  const profile = useProfileStore((s) => s.profile);
  const lookups = useProfileStore((s) => s.lookups);
  const saving = useProfileStore((s) => s.saving);
  const passwordSaving = useProfileStore((s) => s.passwordSaving);
  const fetchAll = useProfileStore((s) => s.fetchAll);
  const saveProfile = useProfileStore((s) => s.saveProfile);
  const changePasswordAction = useProfileStore((s) => s.changePassword);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const dateOfBirthRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState(user?.email ?? "");
  const [departmentId, setDepartmentId] = useState("");
  const [role, setRole] = useState(user?.role ?? "");
  const [active, setActive] = useState(true);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [genderSelect, setGenderSelect] = useState("");
  const [jobTitleId, setJobTitleId] = useState("");
  const [countrySelect, setCountrySelect] = useState("");

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!profile) return;
    setEmail(profile.email);
    setDepartmentId(profile.departmentId ?? "");
    setRole(profile.role ?? "");
    setActive(profile.active ?? true);
    setCreatedAt(profile.createdAt ?? null);
    setGenderSelect(profile.gender ?? "");
    setJobTitleId(profile.jobTitleId ?? "");
    setCountrySelect(profile.country ?? "");
    if (fullNameRef.current) fullNameRef.current.value = profile.fullName ?? "";
    if (emailRef.current) emailRef.current.value = profile.email ?? "";
    if (phoneRef.current) phoneRef.current.value = profile.phone ?? "";
    if (dateOfBirthRef.current) dateOfBirthRef.current.value = profile.dateOfBirth ?? "";
    if (addressRef.current) addressRef.current.value = profile.address ?? "";
  }, [profile]);

  const validateDateOfBirth = (dateStr: string | undefined): string | null => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (d > today) return t("profile.dateOfBirthNoFuture") || "Ngày sinh không được là ngày trong tương lai.";
    const minBirth = new Date(today);
    minBirth.setFullYear(minBirth.getFullYear() - 18);
    if (d > minBirth) return t("profile.dateOfBirthMinAge") || "Phải đủ 18 tuổi.";
    return null;
  };

  const handleSave = async () => {
    const fullName = fullNameRef.current?.value?.trim() ?? "";
    if (!fullName) return;
    const dob = dateOfBirthRef.current?.value?.trim();
    const dobError = validateDateOfBirth(dob || undefined);
    if (dobError) {
      toast({ title: t("profile.updateFailed") || "Update failed", description: dobError, variant: "destructive" });
      return;
    }
    try {
      const updated = await saveProfile({
        fullName,
        email: emailRef.current?.value?.trim() || undefined,
        phone: phoneRef.current?.value?.trim() || undefined,
        ...(user?.role === "ADMIN" ? { departmentId: departmentId || undefined, jobTitleId: jobTitleId || undefined } : {}),
        dateOfBirth: dob || undefined,
        gender: genderSelect || undefined,
        address: addressRef.current?.value?.trim() || undefined,
        country: countrySelect || undefined,
      });
      if (user) {
        login({ ...user, fullName: updated.fullName, email: updated.email });
      }
      setEmail(updated.email);
      toast({ title: t("profile.updated") || "Profile updated" });
    } catch (err: unknown) {
      toast({
        title: t("profile.updateFailed") || "Update failed",
        description: getApiErrorMessage(err) ?? "Could not update profile",
        variant: "destructive",
      });
    }
  };

  const handleChangePassword = async () => {
    const currentPassword = currentPasswordRef.current?.value ?? "";
    const newPassword = newPasswordRef.current?.value ?? "";
    const confirmPassword = confirmPasswordRef.current?.value ?? "";
    if (!currentPassword || !newPassword) return;
    if (newPassword.length < 8) {
      toast({ title: t("profile.passwordMinLength") || "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: t("profile.passwordMismatch") || "Passwords do not match", variant: "destructive" });
      return;
    }
    try {
      await changePasswordAction({ currentPassword, newPassword });
      if (currentPasswordRef.current) currentPasswordRef.current.value = "";
      if (newPasswordRef.current) newPasswordRef.current.value = "";
      if (confirmPasswordRef.current) confirmPasswordRef.current.value = "";
      toast({ title: t("profile.passwordChanged") || "Password changed" });
    } catch (err: unknown) {
      toast({
        title: t("profile.passwordFailed") || "Failed",
        description: getApiErrorMessage(err) ?? "Could not change password",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Account info (read-only) */}
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>{t("profile.title") || "My profile"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-3 rounded-md border bg-muted/40 p-3 text-sm">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">{t("profile.role") || "Role"}</span>
              <Badge variant="outline" className={`w-fit ${getRoleClassName(role)}`}>{role}</Badge>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">{t("profile.status") || "Status"}</span>
              <Badge variant={active ? "default" : "secondary"} className="w-fit">
                {active ? (t("profile.active") || "Active") : (t("profile.inactive") || "Inactive")}
              </Badge>
            </div>
            {createdAt && (
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">{t("profile.createdAt") || "Joined"}</span>
                <span>{new Date(createdAt).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <Label>{t("profile.fullName") || "Full name"}</Label>
            <Input ref={fullNameRef} defaultValue="" placeholder={t("profile.fullNamePlaceholder") || "Your full name"} />
          </div>
          <div className="space-y-1">
            <Label>{t("profile.email") || "Email"}</Label>
            <Input ref={emailRef} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("profile.emailPlaceholder")} />
          </div>
          <div className="space-y-1">
            <Label>{t("profile.phone") || "Phone"}</Label>
            <Input ref={phoneRef} defaultValue="" placeholder={t("profile.phonePlaceholder") || "Phone number"} />
          </div>
          <div className="space-y-1">
            <Label>{t("profile.department") || "Department"}</Label>
            {user?.role === "ADMIN" ? (
              <Select
                value={departmentId || "_none"}
                onValueChange={(v) => setDepartmentId(v === "_none" ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("profile.departmentPlaceholder") || "Select department"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">{t("profile.noDepartment") || "— None —"}</SelectItem>
                  {lookups.departments.filter((d) => d.active).map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                {profile?.departmentName ?? "—"}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label>{t("profile.dateOfBirth") || "Date of birth"}</Label>
            <Input
              ref={dateOfBirthRef}
              type="date"
              defaultValue=""
              max={(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); return d.toISOString().slice(0, 10); })()}
            />
          </div>
          <div className="space-y-1">
            <Label>{t("profile.gender") || "Gender"}</Label>
            <Select value={genderSelect || "_none"} onValueChange={(v) => setGenderSelect(v === "_none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder={t("profile.genderPlaceholder") || "Select"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_none">—</SelectItem>
                <SelectItem value="MALE">{t("profile.genderMale") ?? "Male"}</SelectItem>
                <SelectItem value="FEMALE">{t("profile.genderFemale") ?? "Female"}</SelectItem>
                <SelectItem value="OTHER">{t("profile.genderOther") ?? "Other"}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>{t("profile.jobTitle") || "Job title"}</Label>
            {user?.role === "ADMIN" ? (
              <Select value={jobTitleId || "_none"} onValueChange={(v) => setJobTitleId(v === "_none" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue placeholder={t("profile.jobTitlePlaceholder") || "Chọn chức danh"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">—</SelectItem>
                  {lookups.jobTitles.filter((j) => j.active).map((j) => (
                    <SelectItem key={j.id} value={j.id}>{j.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                {profile?.jobTitleName ?? "—"}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label>{t("profile.country") || "Quốc gia"}</Label>
            <Select value={countrySelect || "_none"} onValueChange={(v) => setCountrySelect(v === "_none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder={t("profile.countryPlaceholder") || "Chọn quốc gia"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_none">— {t("profile.noCountry") || "Không chọn"} —</SelectItem>
                {(countriesList as { code: string; name: string }[]).map((c) => (
                  <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>{t("profile.address") || "Address"}</Label>
            <Input ref={addressRef} defaultValue="" placeholder={t("profile.addressPlaceholder") || "Địa chỉ chi tiết"} />
          </div>
          <Button className="w-full" onClick={handleSave} disabled={saving}>
            {saving ? t("common.saving") : (t("profile.save") || "Save changes")}
          </Button>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>{t("profile.changePassword") || "Change password"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label>{t("profile.currentPassword") || "Current password"}</Label>
            <Input ref={currentPasswordRef} type="password" defaultValue="" placeholder={t("profile.passwordMaskPlaceholder")} />
          </div>
          <div className="space-y-1">
            <Label>{t("profile.newPassword") || "New password"}</Label>
            <Input ref={newPasswordRef} type="password" defaultValue="" placeholder={t("profile.passwordMaskPlaceholder")} />
          </div>
          <div className="space-y-1">
            <Label>{t("profile.confirmPassword") || "Confirm new password"}</Label>
            <Input ref={confirmPasswordRef} type="password" defaultValue="" placeholder={t("profile.passwordMaskPlaceholder")} />
          </div>
          <Button className="w-full" variant="outline" onClick={handleChangePassword} disabled={passwordSaving}>
            {passwordSaving ? t("common.saving") : (t("profile.changePassword") || "Change password")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
