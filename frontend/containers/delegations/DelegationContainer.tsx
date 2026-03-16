"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  getDelegations,
  createDelegation,
  updateDelegation,
  deleteDelegation,
  type DelegationResponse,
} from "@/lib/api/delegations";
import { getDelegationSuggestions, getCurrentUser, type UserSuggestion } from "@/lib/api/users";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ModuleAuditLog } from "@/components/ModuleAuditLog";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** ISO -> yyyy-mm-dd for type="date". */
function toDateLocal(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Min date for type="date": today (no past). */
function minDateLocal(): string {
  return toDateLocal(new Date().toISOString());
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatDate(iso: string): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "short" });
}

export function DelegationContainer() {
  const { user } = useAuth();
  const { t } = useLocale();
  const { toast } = useToast();
  const [role, setRole] = useState<"delegator" | "delegate">("delegator");
  const [list, setList] = useState<DelegationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<DelegationResponse | null>(null);
  const [deleteItem, setDeleteItem] = useState<DelegationResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [formEmail, setFormEmail] = useState("");
  const [formStart, setFormStart] = useState("");
  const [formEnd, setFormEnd] = useState("");
  const [delegateSuggestions, setDelegateSuggestions] = useState<UserSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getDelegations(role);
      setList(data);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    const now = new Date();
    const end = new Date(now);
    end.setDate(end.getDate() + 7);
    setFormEmail("");
    setFormStart(toDateLocal(now.toISOString()));
    setFormEnd(toDateLocal(end.toISOString()));
    setCreateOpen(true);
    setShowSuggestions(false);
    // Cùng phòng: REQUESTER + APPROVER + ADMIN đều được. ADMIN không truyền departmentId = gợi ý tất cả.
    const loadSuggestions = () => {
      if (user?.role === "ADMIN") {
        return getDelegationSuggestions({});
      }
      return getCurrentUser().then((profile) =>
        getDelegationSuggestions({ departmentId: profile.departmentId ?? undefined }),
      );
    };
    loadSuggestions()
      .then((list) => setDelegateSuggestions(list.filter((u) => u.email !== user?.email)))
      .catch(() => setDelegateSuggestions([]));
  };

  const filteredSuggestions = formEmail.trim()
    ? delegateSuggestions.filter(
        (u) =>
          u.email.toLowerCase().includes(formEmail.trim().toLowerCase()) ||
          (u.fullName ?? "").toLowerCase().includes(formEmail.trim().toLowerCase()),
      )
    : delegateSuggestions;

  const openEdit = (d: DelegationResponse) => {
    setEditItem(d);
    const now = new Date();
    const start = new Date(d.startAt);
    const end = new Date(d.endAt);
    if (start.getTime() < now.getTime() || end.getTime() < now.getTime()) {
      const defaultEnd = new Date(now);
      defaultEnd.setDate(defaultEnd.getDate() + 7);
      setFormStart(toDateLocal(now.toISOString()));
      setFormEnd(toDateLocal(defaultEnd.toISOString()));
    } else {
      setFormStart(toDateLocal(d.startAt));
      setFormEnd(toDateLocal(d.endAt));
    }
  };

  const validateCreate = (): string | null => {
    if (!formEmail.trim()) {
      return t("delegation.delegateEmailRequired") || "Delegate email is required";
    }
    if (!EMAIL_REGEX.test(formEmail.trim())) {
      return t("delegation.delegateEmailInvalid") || "Invalid email format";
    }
    if (!formStart || !formEnd) {
      return t("delegation.datesRequired") || "Start and end date are required";
    }
    const startDay = new Date(formStart + "T00:00:00").getTime();
    const endDay = new Date(formEnd + "T00:00:00").getTime();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const nowStart = todayStart.getTime();
    if (startDay < nowStart) {
      return t("delegation.startNotPast") || "Start date cannot be in the past";
    }
    if (endDay < nowStart) {
      return t("delegation.endNotPast") || "End date cannot be in the past";
    }
    if (endDay < startDay) {
      return t("delegation.endAfterStart") || "End must be on or after start";
    }
    return null;
  };

  const handleCreate = async () => {
    const err = validateCreate();
    if (err) {
      toast({ title: t("common.error"), description: err, variant: "destructive" });
      return;
    }
    const startAt = new Date(formStart + "T00:00:00").toISOString();
    const endAt = new Date(formEnd + "T23:59:59").toISOString();
    setSaving(true);
    try {
      await createDelegation({ delegateEmail: formEmail.trim(), startAt, endAt });
      toast({ title: t("delegation.createSuccess") });
      setCreateOpen(false);
      load();
    } catch (e) {
      toast({ title: t("common.error"), description: getApiErrorMessage(e), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const validateUpdate = (): string | null => {
    if (!formStart || !formEnd) {
      return t("delegation.datesRequired") || "Start and end date are required";
    }
    const startDay = new Date(formStart + "T00:00:00").getTime();
    const endDay = new Date(formEnd + "T00:00:00").getTime();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const nowStart = todayStart.getTime();
    if (startDay < nowStart) {
      return t("delegation.startNotPast") || "Start date cannot be in the past";
    }
    if (endDay < nowStart) {
      return t("delegation.endNotPast") || "End date cannot be in the past";
    }
    if (endDay < startDay) {
      return t("delegation.endAfterStart") || "End must be on or after start";
    }
    return null;
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    const err = validateUpdate();
    if (err) {
      toast({ title: t("common.error"), description: err, variant: "destructive" });
      return;
    }
    const startAt = new Date(formStart + "T00:00:00").toISOString();
    const endAt = new Date(formEnd + "T23:59:59").toISOString();
    setSaving(true);
    try {
      await updateDelegation(editItem.id, { startAt, endAt });
      toast({ title: t("delegation.updateSuccess") });
      setEditItem(null);
      load();
    } catch (e) {
      toast({ title: t("common.error"), description: getApiErrorMessage(e), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteDelegation(deleteItem.id);
      toast({ title: t("delegation.deleteSuccess") });
      setDeleteItem(null);
      load();
    } catch (e) {
      toast({ title: t("common.error"), description: getApiErrorMessage(e), variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">{t("delegation.title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("delegation.subtitle")}</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base">{t("delegation.title")}</CardTitle>
          {role === "delegator" && (
            <Button size="sm" onClick={openCreate}>
              {t("delegation.add")}
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Select value={role} onValueChange={(v) => setRole(v as "delegator" | "delegate")}>
              <SelectTrigger className="w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="delegator">{t("delegation.asDelegator")}</SelectItem>
                <SelectItem value="delegate">{t("delegation.asDelegate")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {loading ? (
                <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
              ) : list.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("delegation.empty")}</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      {role === "delegator" ? (
                        <>
                          <TableHead>{t("delegation.delegate")}</TableHead>
                          <TableHead>{t("delegation.startAt")}</TableHead>
                          <TableHead>{t("delegation.endAt")}</TableHead>
                          <TableHead className="w-24">{t("common.action")}</TableHead>
                        </>
                      ) : (
                        <>
                          <TableHead>{t("delegation.delegator")}</TableHead>
                          <TableHead>{t("delegation.startAt")}</TableHead>
                          <TableHead>{t("delegation.endAt")}</TableHead>
                        </>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.map((d) => (
                      <TableRow key={d.id}>
                        {role === "delegator" ? (
                          <>
                            <TableCell className="font-medium">
                              {d.delegateName || d.delegateEmail}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {formatDate(d.startAt)}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {formatDate(d.endAt)}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline" onClick={() => openEdit(d)}>
                                  {t("delegation.edit")}
                                </Button>
                                <Button size="sm" variant="destructive" onClick={() => setDeleteItem(d)}>
                                  {t("delegation.delete")}
                                </Button>
                              </div>
                            </TableCell>
                          </>
                        ) : (
                          <>
                            <TableCell className="font-medium">
                              {d.delegatorName || d.delegatorEmail}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {formatDate(d.startAt)}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {formatDate(d.endAt)}
                            </TableCell>
                          </>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
        </CardContent>
      </Card>

      <ModuleAuditLog targetType="DELEGATION" />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("delegation.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>{t("delegation.delegateEmail")}</Label>
              {user?.role !== "ADMIN" && (
                <p className="text-xs text-muted-foreground">{t("delegation.sameDepartmentOnly")}</p>
              )}
              <div className="relative" ref={suggestRef}>
                <Input
                  type="text"
                  autoComplete="off"
                  value={formEmail}
                  onChange={(e) => {
                    setFormEmail(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder={t("delegation.delegateEmailPlaceholder")}
                />
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <ul className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-md border bg-popover py-1 shadow-md">
                    {filteredSuggestions.slice(0, 10).map((u) => (
                      <li key={u.id}>
                        <button
                          type="button"
                          className="w-full px-3 py-2 text-left text-sm hover:bg-accent"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setFormEmail(u.email);
                            setShowSuggestions(false);
                          }}
                        >
                          <span className="font-medium">{u.fullName || u.email}</span>
                          <span className="ml-2 text-muted-foreground">{u.email}</span>
                          {u.role && <span className="ml-2 text-xs text-muted-foreground">({u.role})</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t("delegation.startAt")}</Label>
              <Input
                type="date"
                min={minDateLocal()}
                value={formStart}
                onChange={(e) => {
                  const v = e.target.value;
                  setFormStart(v);
                  if (v && formEnd && formEnd < v) {
                    setFormEnd(v);
                  }
                }}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("delegation.endAt")}</Label>
              <Input
                type="date"
                min={formStart || minDateLocal()}
                value={formEnd}
                onChange={(e) => setFormEnd(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editItem} onOpenChange={(open) => !open && setEditItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("delegation.edit")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {editItem && (
              <p className="text-sm text-muted-foreground">
                {t("delegation.delegate")}: {editItem.delegateName || editItem.delegateEmail}
              </p>
            )}
            <div className="grid gap-2">
              <Label>{t("delegation.startAt")}</Label>
              <Input
                type="date"
                min={minDateLocal()}
                value={formStart}
                onChange={(e) => {
                  const v = e.target.value;
                  setFormStart(v);
                  if (v && formEnd && formEnd < v) {
                    setFormEnd(v);
                  }
                }}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("delegation.endAt")}</Label>
              <Input
                type="date"
                min={formStart || minDateLocal()}
                value={formEnd}
                onChange={(e) => setFormEnd(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditItem(null)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleUpdate} disabled={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteItem}
        onOpenChange={(open) => !open && setDeleteItem(null)}
        title={t("delegation.delete")}
        description={t("delegation.deleteConfirm")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}
