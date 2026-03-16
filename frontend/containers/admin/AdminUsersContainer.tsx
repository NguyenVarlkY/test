"use client";

/**
 * Màn hình Quản lý người dùng (Admin): 3 tab — Users, Phòng ban, Chức danh.
 * - Users: bảng user, tìm kiếm/lọc, tạo/sửa/xóa, phân quyền.
 * - Các tab còn lại: CRUD đơn giản.
 */
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useRouter } from "next/navigation";

import {
  createDepartment,
  updateDepartment,
  deleteDepartment,
  createJobTitle,
  updateJobTitle,
  deleteJobTitle,
  deleteUser,
  type UserResponse,
  type RoleType,
  type Department,
  type JobTitle,
  type UpdateUserAdminPayload,
} from "@/lib/api/admin";
import { useAdminUsersStore } from "@/stores/adminUsersStore";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getActiveStatusClassName, getRoleClassName, inactiveRowClassName } from "@/lib/statusStyles";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ModuleAuditLog } from "@/components/ModuleAuditLog";
import { getApiErrorMessage } from "@/lib/api/client";
import countriesList from "@/lib/data/countries.json";

type CountryOption = { code: string; name: string };

const ASSIGNABLE_ROLES: RoleType[] = ["APPROVER", "REQUESTER"];

function isManagerOrDirector(job: { name?: string | null; code?: string | null } | undefined): boolean {
  if (!job) return false;
  const s = ((job.name ?? "") + " " + (job.code ?? "")).toLowerCase();
  return /manager|director/.test(s);
}

export function AdminUsersContainer() {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const { toast } = useToast();

  // --- Store: server state (users + lookups) ---
  const usersState = useAdminUsersStore((s) => s.users);
  const lastError = useAdminUsersStore((s) => s.lastError);
  const lookups = useAdminUsersStore((s) => s.lookups);
  const detailUser = useAdminUsersStore((s) => s.detailUser);
  const setDetailUser = useAdminUsersStore((s) => s.setDetailUser);
  const setUsersQuery = useAdminUsersStore((s) => s.setUsersQuery);
  const setUsersPage = useAdminUsersStore((s) => s.setUsersPage);
  const setUsersRoleFilter = useAdminUsersStore((s) => s.setUsersRoleFilter);
  const setUsersActiveFilter = useAdminUsersStore((s) => s.setUsersActiveFilter);
  const fetchUsers = useAdminUsersStore((s) => s.fetchUsers);
  const refreshLookups = useAdminUsersStore((s) => s.refreshLookups);
  const toggleActive = useAdminUsersStore((s) => s.toggleActive);
  const createNewUser = useAdminUsersStore((s) => s.createNewUser);
  const saveUserAdmin = useAdminUsersStore((s) => s.saveUserAdmin);
  const deactivateUser = useAdminUsersStore((s) => s.deactivateUser);
  const removeUserFromList = useAdminUsersStore((s) => s.removeUserFromList);

  // --- Refs: input cho form tạo/sửa (Users, Departments, Job titles) ---
  const searchRef = useRef<HTMLInputElement>(null);
  const deptCodeRef = useRef<HTMLInputElement>(null);
  const deptNameRef = useRef<HTMLInputElement>(null);
  const jtCodeRef = useRef<HTMLInputElement>(null);
  const jtNameRef = useRef<HTMLInputElement>(null);
  const createEmailRef = useRef<HTMLInputElement>(null);
  const createFullNameRef = useRef<HTMLInputElement>(null);
  const createPasswordRef = useRef<HTMLInputElement>(null);

  // --- State: tab Users (danh sách, phân trang, bộ lọc, modal chi tiết) ---
  const [createRole, setCreateRole] = useState<RoleType>("REQUESTER");
  const [createDepartmentId, setCreateDepartmentId] = useState<string>("_none");

  // --- State: tab Departments, Job titles ---
  const [deptLoading, setDeptLoading] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [editingJobTitle, setEditingJobTitle] = useState<JobTitle | null>(null);
  const [tab, setTab] = useState<"users" | "departments" | "jobTitles">("users");
  const [confirmSaveUserOpen, setConfirmSaveUserOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (user?.role !== "ADMIN" || !user?.superAdmin) { router.replace("/dashboard"); return; }
    let cancelled = false;
    (async () => {
      refreshLookups();
      try {
        await fetchUsers();
      } catch (e: unknown) {
        if (cancelled) return;
        const status = (e as { response?: { status?: number } })?.response?.status;
        if (status === 403) {
          await refreshUser();
        }
      }
    })();
    return () => { cancelled = true; };
  }, [isAuthenticated, user?.role, router, refreshLookups, fetchUsers, refreshUser]);

  const handleToggleActive = async (userId: string) => {
    try {
      await toggleActive(userId);
      toast({ title: t("adminUsers.statusUpdated") });
      fetchUsers();
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    }
  };

  const handleSaveDept = async () => {
    const deptCode = deptCodeRef.current?.value?.trim() ?? "";
    const deptName = deptNameRef.current?.value?.trim() ?? "";
    if (!deptCode || !deptName) {
      toast({ title: t("adminUsers.deptCodeNameRequired"), variant: "destructive" });
      return;
    }
    setDeptLoading(true);
    try {
      if (editingDept) {
        await updateDepartment(editingDept.id, { code: deptCode, name: deptName });
        toast({ title: t("adminUsers.deptUpdated"), description: deptName });
      } else {
        await createDepartment({ code: deptCode, name: deptName });
        toast({ title: t("adminUsers.deptCreated"), description: deptName });
      }
      if (deptCodeRef.current) deptCodeRef.current.value = "";
      if (deptNameRef.current) deptNameRef.current.value = "";
      setEditingDept(null);
      refreshLookups();
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setDeptLoading(false);
    }
  };

  const [confirmDeleteDept, setConfirmDeleteDept] = useState<Department | null>(null);
  const [deleteDeptLoading, setDeleteDeptLoading] = useState(false);
  const [confirmDeleteJt, setConfirmDeleteJt] = useState<JobTitle | null>(null);
  const [deleteJtLoading, setDeleteJtLoading] = useState(false);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<UserResponse | null>(null);
  const [deleteUserLoading, setDeleteUserLoading] = useState(false);
  const [jtLoading, setJtLoading] = useState(false);

  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [createUserLoading, setCreateUserLoading] = useState(false);
  const [editUserLoading, setEditUserLoading] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [bulkDeactivateLoading, setBulkDeactivateLoading] = useState(false);

  const handleDeleteDept = (dept: Department) => setConfirmDeleteDept(dept);
  const doDeleteDept = async () => {
    if (!confirmDeleteDept) return;
    setDeleteDeptLoading(true);
    try {
      await deleteDepartment(confirmDeleteDept.id);
      toast({ title: t("common.delete"), description: confirmDeleteDept.name });
      setConfirmDeleteDept(null);
      refreshLookups();
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setDeleteDeptLoading(false);
    }
  };

  const startEditDept = (dept: Department) => {
    setEditingDept(dept);
    if (deptCodeRef.current) deptCodeRef.current.value = dept.code;
    if (deptNameRef.current) deptNameRef.current.value = dept.name;
  };

  const handleSaveJobTitle = async () => {
    const code = jtCodeRef.current?.value?.trim() ?? "";
    const name = jtNameRef.current?.value?.trim() ?? "";
    if (!code || !name) {
      toast({ title: t("adminUsers.deptCodeNameRequired"), variant: "destructive" });
      return;
    }
    setJtLoading(true);
    try {
      if (editingJobTitle) {
        await updateJobTitle(editingJobTitle.id, { code: code.toUpperCase(), name });
        toast({ title: t("adminUsers.userUpdated") });
      } else {
        await createJobTitle({ code: code.toUpperCase(), name });
        toast({ title: t("adminUsers.userCreated") });
      }
      setEditingJobTitle(null);
      if (jtCodeRef.current) jtCodeRef.current.value = "";
      if (jtNameRef.current) jtNameRef.current.value = "";
      refreshLookups();
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setJtLoading(false);
    }
  };

  const doDeleteJobTitle = async () => {
    if (!confirmDeleteJt) return;
    setDeleteJtLoading(true);
    try {
      await deleteJobTitle(confirmDeleteJt.id);
      toast({ title: t("common.delete") });
      setConfirmDeleteJt(null);
      refreshLookups();
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setDeleteJtLoading(false);
    }
  };

  const doDeleteUser = async () => {
    if (!confirmDeleteUser) return;
    const id = confirmDeleteUser.id;
    const name = confirmDeleteUser.fullName || confirmDeleteUser.email;
    setDeleteUserLoading(true);
    try {
      await deleteUser(id);
      setDetailUser(null);
      setConfirmDeleteUser(null);
      removeUserFromList(id);
      toast({ title: t("common.delete"), description: name });
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setDeleteUserLoading(false);
    }
  };

  const handleCreateUser = async () => {
    const email = createEmailRef.current?.value?.trim() ?? "";
    const fullName = createFullNameRef.current?.value?.trim() ?? "";
    const password = createPasswordRef.current?.value?.trim() ?? "";
    const departmentId =
      createDepartmentId && createDepartmentId !== "_none"
        ? createDepartmentId
        : undefined;
    if (!email || !fullName) {
      toast({ title: t("adminUsers.emailAndNameRequired"), variant: "destructive" });
      return;
    }
    if (password && password.length < 6) {
      toast({ title: t("adminUsers.passwordTooShort"), variant: "destructive" });
      return;
    }
    setCreateUserLoading(true);
    try {
      await createNewUser({
        email,
        fullName,
        role: createRole,
        departmentId: departmentId === "_none" ? undefined : departmentId,
        ...(password ? { password } : {}),
      });
      toast({ title: t("adminUsers.userCreated") });
      setCreateUserOpen(false);
      if (createEmailRef.current) createEmailRef.current.value = "";
      if (createFullNameRef.current) createFullNameRef.current.value = "";
      if (createPasswordRef.current) createPasswordRef.current.value = "";
      setCreateDepartmentId("_none");
      setCreateRole("REQUESTER");
      fetchUsers();
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setCreateUserLoading(false);
    }
  };

  const [editForm, setEditForm] = useState<UpdateUserAdminPayload & { id: string } | null>(null);
  useEffect(() => {
    if (editingUser) {
      setEditForm({
        id: editingUser.id,
        fullName: editingUser.fullName ?? "",
        email: editingUser.email ?? "",
        phone: editingUser.phone ?? "",
        departmentId: editingUser.departmentId ?? undefined,
        role: editingUser.role,
        active: editingUser.active,
        dateOfBirth: editingUser.dateOfBirth ?? "",
        gender: editingUser.gender ?? "",
        jobTitleId: editingUser.jobTitleId ?? undefined,
        address: editingUser.address ?? "",
        country: editingUser.country ?? "",
      });
    } else {
      setEditForm(null);
    }
  }, [editingUser]);

  const validateDateOfBirth = (dateStr: string | undefined): string | null => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (d > today) return "Date of birth cannot be in the future.";
    const minBirth = new Date(today);
    minBirth.setFullYear(minBirth.getFullYear() - 18);
    if (d > minBirth) return "Must be at least 18 years old.";
    return null;
  };

  const handleSaveEditUser = async () => {
    if (!editForm || !editingUser) return;
    const dobError = validateDateOfBirth(editForm.dateOfBirth || undefined);
    if (dobError) {
      toast({ title: t("adminUsers.error"), description: dobError, variant: "destructive" });
      return;
    }
    if (editForm.role === "APPROVER") {
      const job = editForm.jobTitleId ? lookups.jobTitles.find((j) => j.id === editForm.jobTitleId) : undefined;
      if (!editForm.jobTitleId || !isManagerOrDirector(job)) {
        toast({ title: t("adminUsers.approverRequiresJobTitle"), description: t("adminUsers.approverRequiresJobTitleDesc"), variant: "destructive" });
        return;
      }
    }
    setConfirmSaveUserOpen(false);
    setEditUserLoading(true);
    try {
      const { id: _unusedId, ...payload } = editForm;
      void _unusedId;
      await saveUserAdmin(editingUser.id, payload);
      toast({ title: t("adminUsers.userUpdated") });
      setEditingUser(null);
      setDetailUser(null);
      fetchUsers();
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setEditUserLoading(false);
    }
  };

  const toggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (user?.role !== "ADMIN" || !user?.superAdmin) return null;

  const data = usersState.data;
  const loading = usersState.loading;
  const users = data?.content ?? [];
  const totalPages = data?.totalPages ?? 1;
  const page = usersState.page;
  const size = usersState.size;
  const roleFilter = usersState.roleFilter;
  const activeFilter = usersState.activeFilter;
  const departments = lookups.departments;
  const jobTitles = lookups.jobTitles;

  const toggleSelectAll = () => {
    if (selectedUserIds.size === users.length) setSelectedUserIds(new Set());
    else setSelectedUserIds(new Set(users.map((u) => u.id)));
  };

  const handleBulkDeactivate = async () => {
    const ids = Array.from(selectedUserIds).filter((id) => users.some((u) => u.id === id && u.email !== user?.email));
    if (ids.length === 0) return;
    setBulkDeactivateLoading(true);
    try {
      for (const id of ids) await deactivateUser(id);
      toast({ title: t("adminUsers.userDeactivated"), description: `${ids.length} ${t("adminUsers.usersDeactivated")}` });
      setSelectedUserIds(new Set());
      fetchUsers();
    } catch (err: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setBulkDeactivateLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">{t("adminUsers.pageTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("adminUsers.pageDescription")}</p>
      </div>
      <div className="space-y-4">
        {/* Tab switcher */}
        <div className="flex gap-2">
        <Button size="sm" variant={tab === "users" ? "default" : "outline"} onClick={() => setTab("users")}>
          {t("adminUsers.tabUsers")}
        </Button>
        <Button size="sm" variant={tab === "departments" ? "default" : "outline"} onClick={() => setTab("departments")}>
          {t("adminUsers.tabDepartments")}
          {departments.length > 0 && <Badge className="ml-2 px-1.5 py-0 text-[11px]">{departments.length}</Badge>}
        </Button>
        <Button size="sm" variant={tab === "jobTitles" ? "default" : "outline"} onClick={() => setTab("jobTitles")}>
          {t("adminUsers.tabJobTitles")}
          {jobTitles.length > 0 && <Badge className="ml-2 px-1.5 py-0 text-[11px]">{jobTitles.length}</Badge>}
        </Button>
        </div>

        {tab === "users" && (
        <>
          {lastError && (
            <div className="rounded-md border border-muted bg-muted/50 px-3 py-2 text-sm text-muted-foreground flex items-center justify-between gap-2">
              <span>{t("adminUsers.loadError") || "Không tải được danh sách. Vui lòng thử lại."}</span>
              <Button size="sm" variant="outline" onClick={() => fetchUsers({ page: usersState.page })}>
                {t("common.refresh")}
              </Button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
            <Input
              ref={searchRef}
              placeholder={t("adminUsers.searchPlaceholder")}
              className="w-52"
              defaultValue=""
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                const q = searchRef.current?.value?.trim() ?? "";
                setUsersQuery(q);
                setUsersPage(0);
                fetchUsers({ page: 0 });
              }}
            />
            <Select
              value={roleFilter}
              onValueChange={(v) => {
                setUsersRoleFilter(v as RoleType | "_all");
                setUsersPage(0);
                fetchUsers({ page: 0 });
              }}
            >
              <SelectTrigger className="w-36"><SelectValue placeholder={t("adminUsers.roleLabel")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="_all">{t("adminUsers.allRoles")}</SelectItem>
                {(["ADMIN", "APPROVER", "REQUESTER"] as RoleType[]).map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select
              value={activeFilter === "_all" ? "_all" : activeFilter ? "active" : "inactive"}
              onValueChange={(v) => {
                setUsersActiveFilter(v === "_all" ? "_all" : v === "active");
                setUsersPage(0);
                fetchUsers({ page: 0 });
              }}
            >
              <SelectTrigger className="w-32"><SelectValue placeholder={t("adminUsers.statusPlaceholder")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="_all">{t("adminUsers.allStatus")}</SelectItem>
                <SelectItem value="active">{t("adminUsers.statusActive")}</SelectItem>
                <SelectItem value="inactive">{t("adminUsers.deactivate")}</SelectItem>
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const q = searchRef.current?.value?.trim() ?? "";
                setUsersQuery(q);
                setUsersPage(0);
                fetchUsers({ page: 0 });
              }}
            >
              {t("adminUsers.search")}
            </Button>
            </div>
            {selectedUserIds.size > 0 && (
              <Button
                size="sm"
                variant="destructive"
                onClick={handleBulkDeactivate}
                disabled={bulkDeactivateLoading}
              >
                {bulkDeactivateLoading ? t("common.saving") : t("adminUsers.deleteSelected", { count: String(selectedUserIds.size) })}
              </Button>
            )}
            <Dialog open={createUserOpen} onOpenChange={setCreateUserOpen}>
              <DialogTrigger asChild>
                <Button size="sm">{t("adminUsers.createUser")}</Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{t("adminUsers.createUser")}</DialogTitle>
                  <DialogDescription className="sr-only">{t("adminUsers.createUserDesc")}</DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="space-y-1">
                      <Label>{t("adminUsers.tableEmail")}</Label>
                      <Input ref={createEmailRef} type="email" placeholder={t("adminUsers.emailPlaceholder")} defaultValue="" />
                    </div>
                    <div className="space-y-1">
                      <Label>{t("profile.fullName")}</Label>
                      <Input ref={createFullNameRef} placeholder={t("adminUsers.fullNamePlaceholder")} defaultValue="" />
                    </div>
                    <div className="space-y-1">
                      <Label>{t("adminUsers.passwordLabel")}</Label>
                      <Input ref={createPasswordRef} type="password" placeholder={t("adminUsers.passwordPlaceholder")} defaultValue="" />
                      <p className="text-xs text-muted-foreground">{t("adminUsers.passwordHint")}</p>
                    </div>
                    <div className="space-y-1">
                      <Label>{t("profile.department")}</Label>
                      <Select
                        value={createDepartmentId}
                        onValueChange={(v) => setCreateDepartmentId(v)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t("profile.departmentPlaceholder")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="_none">{t("adminUsers.noSelect")}</SelectItem>
                          {departments.filter((d) => d.active).map((d) => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.name} ({d.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>{t("adminUsers.roleLabel")}</Label>
                    <Select value={createRole} onValueChange={(v) => setCreateRole(v as RoleType)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(["ADMIN", "APPROVER", "REQUESTER"] as RoleType[]).map((r) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full" onClick={handleCreateUser} disabled={createUserLoading}>
                    {createUserLoading ? t("common.saving") : t("adminUsers.create")}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {loading && !data ? (
            <div className="h-48 animate-pulse rounded bg-muted" />
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        checked={users.length > 0 && selectedUserIds.size === users.length}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded border-input"
                        aria-label={t("adminUsers.selectAll")}
                      />
                    </TableHead>
                    <TableHead className="w-12 text-center">{t("adminUsers.tableStt")}</TableHead>
                    <TableHead>{t("adminUsers.tableEmail")}</TableHead>
                    <TableHead>{t("adminUsers.tableFullName")}</TableHead>
                    <TableHead>{t("adminUsers.tableDepartment")}</TableHead>
                    <TableHead>{t("adminUsers.tableJobTitle")}</TableHead>
                    <TableHead>{t("adminUsers.tableRole")}</TableHead>
                    <TableHead>{t("adminUsers.tableStatus")}</TableHead>
                    <TableHead className="w-[140px]">{t("adminUsers.tableActions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 && !loading && (
                    <TableRow>
                      <TableCell colSpan={9} className="h-32 text-center text-muted-foreground text-sm">
                        {t("adminUsers.emptyUsers") || "Không có người dùng nào."}
                      </TableCell>
                    </TableRow>
                  )}
                  {users.map((u, index) => (
                    <TableRow
                      key={u.id}
                      className={`cursor-pointer hover:bg-muted/50 ${!u.active ? inactiveRowClassName : ""}`}
                      onClick={() => { setDetailUser(u); setEditingUser(null); }}
                    >
                      <TableCell className="w-10" onClick={(e) => e.stopPropagation()}>
                        {u.email !== user?.email && (
                          <input
                            type="checkbox"
                            checked={selectedUserIds.has(u.id)}
                            onChange={() => toggleSelectUser(u.id)}
                            className="h-4 w-4 rounded border-input"
                            aria-label={t("adminUsers.selectUser")}
                          />
                        )}
                      </TableCell>
                      <TableCell className="w-12 text-center text-muted-foreground">
                        {(page * size) + index + 1}
                      </TableCell>
                      <TableCell className="font-medium">{u.email}</TableCell>
                      <TableCell>{u.fullName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{u.departmentName || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{u.jobTitleName || "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${getRoleClassName(u.role)}`}>
                          {u.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getActiveStatusClassName(u.active)}>
                          {u.active ? t("profile.active") : t("profile.inactive")}
                        </Badge>
                      </TableCell>
                      <TableCell className="flex flex-wrap gap-1" onClick={(e) => e.stopPropagation()}>
                        {u.active ? (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleToggleActive(u.id)}
                          >
                            {t("adminUsers.deactivate")}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => handleToggleActive(u.id)}
                          >
                            {t("adminUsers.activate")}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page === 0}
                onClick={() => {
                  const next = Math.max(0, page - 1);
                  setUsersPage(next);
                  fetchUsers({ page: next });
                }}
              >
                {t("common.previous")}
              </Button>
              <span className="text-sm text-muted-foreground">{t("adminUsers.pageInfo").replace("{page}", String(page + 1)).replace("{total}", String(totalPages))}</span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages - 1}
                onClick={() => {
                  const next = page + 1;
                  setUsersPage(next);
                  fetchUsers({ page: next });
                }}
              >
                {t("common.next")}
              </Button>
            </div>
          )}
        </>
      )}

      {tab === "departments" && (
        <div className="grid gap-6 md:grid-cols-[1fr,1.5fr]">
          {/* Create/Edit form */}
          <Card>
            <CardHeader>
              <CardTitle>{editingDept ? t("adminUsers.deptEditTitle") : t("adminUsers.deptCreateTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label>{t("adminUsers.deptCode")}</Label>
                <Input
                  ref={deptCodeRef}
                  defaultValue=""
                  placeholder={t("adminUsers.deptCodePlaceholder")}
                  onInput={(e) => { const el = e.target as HTMLInputElement; el.value = el.value.toUpperCase(); }}
                />
              </div>
              <div className="space-y-1">
                <Label>{t("adminUsers.deptName")}</Label>
                <Input ref={deptNameRef} defaultValue="" placeholder={t("adminUsers.deptNamePlaceholder")} />
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={handleSaveDept} disabled={deptLoading}>
                  {deptLoading ? t("common.saving") : editingDept ? t("common.save") : t("adminUsers.createDept")}
                </Button>
                {editingDept && (
                  <Button variant="outline" onClick={() => { setEditingDept(null); if (deptCodeRef.current) deptCodeRef.current.value = ""; if (deptNameRef.current) deptNameRef.current.value = ""; }}>
                    {t("common.cancel")}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* List */}
          <Card>
            <CardHeader><CardTitle>{t("adminUsers.deptList")} ({departments.length})</CardTitle></CardHeader>
            <CardContent>
              {departments.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("adminUsers.emptyDept")}</p>
              ) : (
                <div className="space-y-2">
                  {departments.map((d, index) => (
                    <div key={d.id} className="flex items-center justify-between rounded-md border p-3">
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground font-mono text-sm w-6">{index + 1}.</span>
                        <div>
                          <p className="font-medium">{d.name}</p>
                          <p className="text-xs text-muted-foreground">{d.code}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => startEditDept(d)}>{t("adminUsers.edit")}</Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDeleteDept(d)}>{t("common.delete")}</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "jobTitles" && (
        <div className="grid gap-6 md:grid-cols-[1fr,1.5fr]">
          <Card>
            <CardHeader>
              <CardTitle>{editingJobTitle ? t("adminUsers.jtEditTitle") : t("adminUsers.jtCreateTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label>{t("adminUsers.jtCode")}</Label>
                <Input
                  ref={jtCodeRef}
                  defaultValue=""
                  placeholder={t("adminUsers.jtCodePlaceholder")}
                  onInput={(e) => { const el = e.target as HTMLInputElement; el.value = el.value.toUpperCase(); }}
                />
              </div>
              <div className="space-y-1">
                <Label>{t("adminUsers.jtName")}</Label>
                <Input ref={jtNameRef} defaultValue="" placeholder={t("adminUsers.jtNamePlaceholder")} />
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={handleSaveJobTitle} disabled={jtLoading}>
                  {jtLoading ? t("common.saving") : editingJobTitle ? t("common.save") : t("adminUsers.createJt")}
                </Button>
                {editingJobTitle && (
                  <Button variant="outline" onClick={() => { setEditingJobTitle(null); if (jtCodeRef.current) jtCodeRef.current.value = ""; if (jtNameRef.current) jtNameRef.current.value = ""; }}>
                    {t("common.cancel")}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t("adminUsers.jtList")} ({jobTitles.length})</CardTitle></CardHeader>
            <CardContent>
              {jobTitles.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("adminUsers.emptyJt")}</p>
              ) : (
                <div className="space-y-2">
                  {jobTitles.map((j, index) => (
                    <div key={j.id} className="flex items-center justify-between rounded-md border p-3">
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground font-mono text-sm w-6">{index + 1}.</span>
                        <div>
                          <p className="font-medium">{j.name}</p>
                          <p className="text-xs text-muted-foreground">{j.code}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => { setEditingJobTitle(j); if (jtCodeRef.current) jtCodeRef.current.value = j.code; if (jtNameRef.current) jtNameRef.current.value = j.name; }}>{t("adminUsers.edit")}</Button>
                        <Button size="sm" variant="destructive" onClick={() => setConfirmDeleteJt(j)}>{t("common.delete")}</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <ModuleAuditLog targetType="USER" />

      <ConfirmDialog
        open={!!confirmDeleteDept}
        onOpenChange={(open) => !open && setConfirmDeleteDept(null)}
        title={t("confirm.deleteDepartment")}
        description={(confirmDeleteDept && t("confirm.deleteDepartmentDesc", { name: confirmDeleteDept.name })) || ""}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        variant="destructive"
        loading={deleteDeptLoading}
        onConfirm={doDeleteDept}
      />

      <ConfirmDialog
        open={!!confirmDeleteJt}
        onOpenChange={(open) => !open && setConfirmDeleteJt(null)}
        title={t("adminUsers.deleteJtTitle")}
        description={confirmDeleteJt ? t("adminUsers.deleteJtDesc", { name: confirmDeleteJt.name }) : ""}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        variant="destructive"
        loading={deleteJtLoading}
        onConfirm={doDeleteJobTitle}
      />
      <ConfirmDialog
        open={!!confirmDeleteUser}
        onOpenChange={(open) => !open && setConfirmDeleteUser(null)}
        title={t("common.delete")}
        description={confirmDeleteUser ? (t("adminUsers.deleteUserConfirmDesc", { name: confirmDeleteUser.fullName || confirmDeleteUser.email }) || `Xóa user "${confirmDeleteUser.fullName || confirmDeleteUser.email}"? (sẽ vô hiệu tài khoản)`) : ""}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        variant="destructive"
        loading={deleteUserLoading}
        onConfirm={doDeleteUser}
      />

      <ConfirmDialog
        open={confirmSaveUserOpen}
        onOpenChange={(open) => !open && setConfirmSaveUserOpen(false)}
        title={t("adminUsers.confirmSaveUser")}
        description={t("adminUsers.confirmSaveUserDesc")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.save")}
        loading={editUserLoading}
        onConfirm={handleSaveEditUser}
      />

      {/* Detail modal: scrollable body + sticky footer so Submit is always visible; confirm before save. */}
      <Dialog open={!!detailUser} onOpenChange={(open) => { if (!open) { setDetailUser(null); setEditingUser(null); setConfirmSaveUserOpen(false); } }}>
        <DialogContent className="max-w-md flex max-h-[90vh] flex-col p-6 gap-4">
          <DialogHeader className="shrink-0">
            <DialogTitle>{editingUser?.id === detailUser?.id ? t("adminUsers.editUser") : t("adminUsers.userDetail")}</DialogTitle>
            <DialogDescription className="sr-only">{editingUser?.id === detailUser?.id ? t("adminUsers.editDesc") : t("adminUsers.detailDesc")}</DialogDescription>
          </DialogHeader>
          {detailUser && editingUser?.id !== detailUser?.id && (
            <div className="space-y-4 min-h-0 overflow-y-auto">
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-muted">
                  <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-muted-foreground">
                    {detailUser.fullName?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                </div>
                <div>
                  <p className="font-semibold">{detailUser.fullName}</p>
                  <p className="text-sm text-muted-foreground">{detailUser.email}</p>
                  <Badge variant="outline" className={`mt-1 ${getRoleClassName(detailUser.role)}`}>{detailUser.role}</Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-4 text-sm bg-muted/30">
                <div><p className="text-xs text-muted-foreground">{t("profile.phone")}</p><p>{detailUser.phone || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("profile.department")}</p><p>{detailUser.departmentName || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("profile.dateOfBirth")}</p><p>{detailUser.dateOfBirth ? new Date(detailUser.dateOfBirth).toLocaleDateString() : "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("profile.gender")}</p><p>{detailUser.gender || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("profile.jobTitle")}</p><p>{detailUser.jobTitleName || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("profile.country")}</p><p>{(countriesList as CountryOption[]).find((c) => c.code === detailUser.country)?.name ?? detailUser.country ?? "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("profile.address")}</p><p>{detailUser.address || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("profile.status")}</p><Badge variant="outline" className={getActiveStatusClassName(detailUser.active)}>{detailUser.active ? t("profile.active") : t("profile.inactive")}</Badge></div>
                <div><p className="text-xs text-muted-foreground">{t("adminUsers.createdAt")}</p><p>{detailUser.createdAt ? new Date(detailUser.createdAt).toLocaleString() : "—"}</p></div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button className="flex-1 min-w-0" onClick={() => { setDetailUser(null); setEditingUser(null); router.push(`/admin/users/${detailUser.id}`); }}>{t("adminUsers.edit")}</Button>
                <Button variant="destructive" onClick={() => setConfirmDeleteUser(detailUser)}>{t("common.delete")}</Button>
                <Button variant="outline" onClick={() => { setDetailUser(null); setEditingUser(null); }}>{t("common.close")}</Button>
              </div>
            </div>
          )}
          {detailUser && editingUser?.id === detailUser?.id && editForm && (
            <>
            <div className="min-h-0 flex-1 overflow-y-auto space-y-3">
              <div className="space-y-1">
                <Label>{t("profile.fullName")}</Label>
                <Input value={editForm.fullName ?? ""} onChange={(e) => setEditForm((f) => f ? { ...f, fullName: e.target.value } : null)} placeholder={t("adminUsers.fullNamePlaceholder")} />
              </div>
              <div className="space-y-1">
                <Label>{t("profile.email")}</Label>
                <Input type="email" value={editForm.email ?? ""} onChange={(e) => setEditForm((f) => f ? { ...f, email: e.target.value } : null)} placeholder={t("adminUsers.emailPlaceholder")} />
              </div>
              <div className="space-y-1">
                <Label>{t("profile.phone")}</Label>
                <Input value={editForm.phone ?? ""} onChange={(e) => setEditForm((f) => f ? { ...f, phone: e.target.value } : null)} placeholder={t("profile.phonePlaceholder")} />
              </div>
              <div className="space-y-1">
                <Label>{t("profile.department")}</Label>
                <Select value={editForm.departmentId ?? "_none"} onValueChange={(v) => setEditForm((f) => f ? { ...f, departmentId: v === "_none" ? null : v } : null)}>
                  <SelectTrigger><SelectValue placeholder={t("profile.departmentPlaceholder")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">{t("adminUsers.noSelect")}</SelectItem>
                    {departments.filter((d) => d.active).map((d) => (
                      <SelectItem key={d.id} value={d.id}>{d.name} ({d.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{t("profile.jobTitle")}</Label>
                <Select
                  value={editForm.jobTitleId ?? "_none"}
                  onValueChange={(v) => {
                    const jobId = v === "_none" ? null : v;
                    const job = jobId ? jobTitles.filter((j) => j.active).find((j) => j.id === jobId) : undefined;
                    setEditForm((f) => {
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
                    {jobTitles.filter((j) => j.active).map((j) => (
                      <SelectItem key={j.id} value={j.id}>{j.name} ({j.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{t("adminUsers.jobTitleApproverHint") ?? "Chọn Manager hoặc Director để tự gán role APPROVER."}</p>
              </div>
              <div className="space-y-1">
                <Label>{t("adminUsers.roleAssign")}</Label>
                <Select
                  value={editForm.role}
                  onValueChange={(v) => {
                    if (v === "APPROVER") {
                      const job = editForm.jobTitleId ? jobTitles.find((j) => j.id === editForm.jobTitleId) : undefined;
                      if (!editForm.jobTitleId || !isManagerOrDirector(job)) {
                        toast({ title: t("adminUsers.approverRequiresJobTitle"), description: t("adminUsers.approverRequiresJobTitleDesc"), variant: "destructive" });
                        return;
                      }
                    }
                    setEditForm((f) => (f ? { ...f, role: v as RoleType } : null));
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
              <div className="space-y-1">
                <Label>{t("profile.status")}</Label>
                <Select value={editForm.active ? "active" : "inactive"} onValueChange={(v) => setEditForm((f) => f ? { ...f, active: v === "active" } : null)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t("profile.active")}</SelectItem>
                    <SelectItem value="inactive">{t("profile.inactive")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{t("profile.dateOfBirth")}</Label>
                <Input type="date" value={editForm.dateOfBirth ?? ""} onChange={(e) => setEditForm((f) => f ? { ...f, dateOfBirth: e.target.value } : null)} max={(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); return d.toISOString().slice(0, 10); })()} />
              </div>
              <div className="space-y-1">
                <Label>{t("profile.gender")}</Label>
                <Select value={editForm.gender ?? "_none"} onValueChange={(v) => setEditForm((f) => f ? { ...f, gender: v === "_none" ? "" : v } : null)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">—</SelectItem>
                    <SelectItem value="MALE">{t("profile.genderMale")}</SelectItem>
                    <SelectItem value="FEMALE">{t("profile.genderFemale")}</SelectItem>
                    <SelectItem value="OTHER">{t("profile.genderOther")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{t("profile.country")}</Label>
                <Select value={editForm.country ?? "_none"} onValueChange={(v) => setEditForm((f) => f ? { ...f, country: v === "_none" ? "" : v } : null)}>
                  <SelectTrigger><SelectValue placeholder={t("profile.countryPlaceholder")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">{t("profile.noCountry")}</SelectItem>
                    {(countriesList as CountryOption[]).map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{t("profile.address")}</Label>
                <Input value={editForm.address ?? ""} onChange={(e) => setEditForm((f) => f ? { ...f, address: e.target.value } : null)} placeholder={t("adminUsers.addressPlaceholder")} />
              </div>
            </div>
            <div className="shrink-0 flex gap-2 border-t bg-muted/30 px-6 py-4">
              <Button className="flex-1" onClick={() => setConfirmSaveUserOpen(true)} disabled={editUserLoading}>{editUserLoading ? t("common.saving") : t("common.save")}</Button>
              <Button variant="outline" onClick={() => setEditingUser(null)}>{t("common.cancel")}</Button>
            </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
