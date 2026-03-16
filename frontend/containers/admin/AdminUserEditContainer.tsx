"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  getAdminUserById,
  getDepartments,
  getJobTitles,
  updateUserAdmin,
  resetUserPassword,
  type UserResponse,
  type RoleType,
  type UpdateUserAdminPayload,
  type Department,
  type JobTitle,
} from "@/lib/api/admin";
import { getApiErrorMessage } from "@/lib/api/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import countriesList from "@/lib/data/countries.json";

type CountryOption = { code: string; name: string };

const ASSIGNABLE_ROLES: RoleType[] = ["APPROVER", "REQUESTER"];

function isManagerOrDirector(job: { name?: string | null; code?: string | null } | undefined): boolean {
  if (!job) return false;
  const s = ((job.name ?? "") + " " + (job.code ?? "")).toLowerCase();
  return /manager|director/.test(s);
}

export function AdminUserEditContainer({ id }: { id: string }) {
  const router = useRouter();
  const { user: currentUser, isAuthenticated } = useAuth();
  const { t } = useLocale();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<UserResponse | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [jobTitles, setJobTitles] = useState<JobTitle[]>([]);
  const [form, setForm] = useState<UpdateUserAdminPayload | null>(null);

  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || currentUser?.role !== "ADMIN" || !currentUser?.superAdmin) {
      router.replace("/dashboard");
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const [u, depts, jts] = await Promise.all([
          getAdminUserById(id),
          getDepartments().catch(() => []),
          getJobTitles().catch(() => []),
        ]);
        setUser(u);
        setDepartments(depts.filter((d) => d.active));
        setJobTitles(jts.filter((j) => j.active));
        setForm({
          fullName: u.fullName,
          email: u.email,
          phone: u.phone ?? undefined,
          departmentId: u.departmentId ?? null,
          role: u.role,
          active: u.active,
          dateOfBirth: u.dateOfBirth ?? undefined,
          gender: u.gender ?? undefined,
          jobTitleId: u.jobTitleId ?? null,
          address: u.address ?? undefined,
          country: u.country ?? undefined,
          superAdmin: u.superAdmin ?? false,
        });
      } catch (err) {
        toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
        router.push("/admin/users");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isAuthenticated, currentUser?.role, router, toast, t]);

  const handleSave = async () => {
    if (!form || !user) return;
    if (form.role === "ADMIN" && user.role !== "ADMIN") {
      toast({ title: t("adminUsers.noAssignAdmin"), variant: "destructive" });
      return;
    }
    if (form.role === "APPROVER") {
      const job = form.jobTitleId ? jobTitles.find((j) => j.id === form!.jobTitleId) : undefined;
      if (!form.jobTitleId || !isManagerOrDirector(job)) {
        toast({
          title: t("adminUsers.approverRequiresJobTitle") ?? "Yêu cầu chức danh",
          description: t("adminUsers.approverRequiresJobTitleDesc") ?? "Chọn chức danh Manager hoặc Director khi gán role APPROVER.",
          variant: "destructive",
        });
        return;
      }
    }
    setSaving(true);
    try {
      await updateUserAdmin(user.id, form);
      toast({ title: t("adminUsers.userUpdated") });
      router.back();
    } catch (err) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    const pwd = resetPasswordValue.trim();
    if (pwd.length < 6) {
      toast({ title: t("adminUsers.passwordTooShort"), variant: "destructive" });
      return;
    }
    setResetPasswordLoading(true);
    try {
      await resetUserPassword(user!.id, pwd);
      toast({ title: t("adminUsers.resetPasswordSuccess") });
      setResetPasswordOpen(false);
      setResetPasswordValue("");
      router.back();
    } catch (err) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setResetPasswordLoading(false);
    }
  };

  if (loading || !user || !form) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="text-muted-foreground">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">{t("adminUsers.editUser")}</h2>
        <p className="text-sm text-muted-foreground">{t("adminUsers.editDesc")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{user.fullName || user.email}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("profile.fullName")}</Label>
              <Input
                value={form.fullName ?? ""}
                onChange={(e) => setForm((f) => (f ? { ...f, fullName: e.target.value } : null))}
                placeholder={t("adminUsers.fullNamePlaceholder")}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("profile.email")}</Label>
              <Input
                type="email"
                value={form.email ?? ""}
                onChange={(e) => setForm((f) => (f ? { ...f, email: e.target.value } : null))}
                placeholder={t("adminUsers.emailPlaceholder")}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("profile.phone")}</Label>
              <Input
                value={form.phone ?? ""}
                onChange={(e) => setForm((f) => (f ? { ...f, phone: e.target.value } : null))}
                placeholder={t("profile.phonePlaceholder")}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("profile.department")}</Label>
              <Select
                value={form.departmentId ?? "_none"}
                onValueChange={(v) => setForm((f) => (f ? { ...f, departmentId: v === "_none" ? null : v } : null))}
              >
                <SelectTrigger><SelectValue placeholder={t("profile.departmentPlaceholder")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">{t("adminUsers.noSelect")}</SelectItem>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name} ({d.code})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("profile.jobTitle")}</Label>
              <Select
                value={form.jobTitleId ?? "_none"}
                onValueChange={(v) => {
                  const jobId = v === "_none" ? null : v;
                  const job = jobId ? jobTitles.find((j) => j.id === jobId) : undefined;
                  setForm((f) => {
                    if (!f) return f;
                    const next = { ...f, jobTitleId: jobId };
                    if (job && isManagerOrDirector(job)) next.role = "APPROVER";
                    return next;
                  });
                }}
              >
                <SelectTrigger><SelectValue placeholder={t("adminUsers.jobTitlePlaceholder")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">{t("adminUsers.noSelect")}</SelectItem>
                  {jobTitles.map((j) => (
                    <SelectItem key={j.id} value={j.id}>{j.name} ({j.code})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{t("adminUsers.jobTitleApproverHint") ?? "Chọn Manager hoặc Director để tự gán role APPROVER."}</p>
            </div>
            <div className="space-y-2">
              <Label>{t("adminUsers.roleAssign")}</Label>
              <Select
                value={form.role}
                onValueChange={(v) => {
                  if (v === "APPROVER") {
                    const job = form.jobTitleId ? jobTitles.find((j) => j.id === form.jobTitleId) : undefined;
                    if (!form.jobTitleId || !isManagerOrDirector(job)) {
                      toast({
                        title: t("adminUsers.approverRequiresJobTitle") ?? "Yêu cầu chức danh",
                        description: t("adminUsers.approverRequiresJobTitleDesc") ?? "Chọn chức danh Manager hoặc Director trước khi gán role APPROVER.",
                        variant: "destructive",
                      });
                      return;
                    }
                  }
                  setForm((f) => (f ? { ...f, role: v as RoleType } : null));
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ASSIGNABLE_ROLES.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{t("adminUsers.noAssignAdmin")}</p>
            </div>
            {currentUser?.superAdmin && form.role === "ADMIN" && (
              <div className="space-y-2">
                <Label>{t("adminUsers.superAdminLabel") ?? "Admin tổng"}</Label>
                <Select
                  value={form.superAdmin ? "yes" : "no"}
                  onValueChange={(v) => setForm((f) => (f ? { ...f, superAdmin: v === "yes" } : null))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no">{t("adminUsers.superAdminNo") ?? "Admin phòng (chỉ xem phòng mình)"}</SelectItem>
                    <SelectItem value="yes">{t("adminUsers.superAdminYes") ?? "Admin tổng (xem mọi request)"}</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{t("adminUsers.superAdminHint") ?? "Chỉ admin tổng mới được bật và mới set cho user khác."}</p>
              </div>
            )}
            <div className="space-y-2">
              <Label>{t("profile.status")}</Label>
              <Select
                value={form.active ? "active" : "inactive"}
                onValueChange={(v) => setForm((f) => (f ? { ...f, active: v === "active" } : null))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t("profile.active")}</SelectItem>
                  <SelectItem value="inactive">{t("profile.inactive")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("profile.dateOfBirth")}</Label>
              <Input
                type="date"
                value={form.dateOfBirth ?? ""}
                onChange={(e) => setForm((f) => (f ? { ...f, dateOfBirth: e.target.value } : null))}
                max={(() => {
                  const d = new Date();
                  d.setFullYear(d.getFullYear() - 18);
                  return d.toISOString().slice(0, 10);
                })()}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("profile.gender")}</Label>
              <Select
                value={form.gender ?? "_none"}
                onValueChange={(v) => setForm((f) => (f ? { ...f, gender: v === "_none" ? "" : v } : null))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">—</SelectItem>
                  <SelectItem value="MALE">{t("profile.genderMale")}</SelectItem>
                  <SelectItem value="FEMALE">{t("profile.genderFemale")}</SelectItem>
                  <SelectItem value="OTHER">{t("profile.genderOther")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("profile.country")}</Label>
              <Select
                value={form.country ?? "_none"}
                onValueChange={(v) => setForm((f) => (f ? { ...f, country: v === "_none" ? "" : v } : null))}
              >
                <SelectTrigger><SelectValue placeholder={t("profile.countryPlaceholder")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">{t("profile.noCountry")}</SelectItem>
                  {(countriesList as CountryOption[]).map((c) => (
                    <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t("profile.address")}</Label>
              <Input
                value={form.address ?? ""}
                onChange={(e) => setForm((f) => (f ? { ...f, address: e.target.value } : null))}
                placeholder={t("adminUsers.addressPlaceholder")}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 justify-end pt-4 border-t">
            <Button variant="outline" onClick={() => router.push("/admin/users")}>
              {t("requests.back")}
            </Button>
            <Button
              variant="outline"
              onClick={() => { setResetPasswordValue(""); setResetPasswordOpen(true); }}
            >
              {t("adminUsers.resetPassword")}
            </Button>
            <Button disabled={saving} onClick={handleSave}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={resetPasswordOpen} onOpenChange={setResetPasswordOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adminUsers.resetPasswordTitle")}</DialogTitle>
            <DialogDescription>
              {t("adminUsers.resetPasswordDesc", { email: user.email })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>{t("adminUsers.newPasswordLabel")}</Label>
            <Input
              type="password"
              value={resetPasswordValue}
              onChange={(e) => setResetPasswordValue(e.target.value)}
              placeholder={t("adminUsers.passwordPlaceholder")}
            />
            <p className="text-xs text-muted-foreground">{t("adminUsers.passwordHint")}</p>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => { setResetPasswordOpen(false); setResetPasswordValue(""); }}
              disabled={resetPasswordLoading}
            >
              {t("common.cancel")}
            </Button>
            <Button type="button" onClick={handleResetPassword} disabled={resetPasswordLoading}>
              {resetPasswordLoading ? t("common.saving") : t("adminUsers.resetPassword")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
