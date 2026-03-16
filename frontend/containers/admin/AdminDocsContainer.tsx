"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useRouter } from "next/navigation";
import {
  getAdminDocs,
  createDoc,
  updateDoc,
  setDocActive,
  deleteDoc,
  type DocArticle,
} from "@/lib/api/docs";
import { getDocStatusClassName, inactiveRowClassName } from "@/lib/statusStyles";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export function AdminDocsContainer() {
  const { user, isAuthenticated, isInitialized } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const { toast } = useToast();
  const [list, setList] = useState<DocArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<DocArticle | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formSortOrder, setFormSortOrder] = useState(0);
  const [formLocale, setFormLocale] = useState<string>("");
  const [saveLoading, setSaveLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<DocArticle | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toggleActiveLoading, setToggleActiveLoading] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminDocs();
      setList(Array.isArray(data) ? data : []);
    } catch {
      toast({ title: t("adminUsers.error"), description: t("adminDocs.errorLoad"), variant: "destructive" });
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    if (!isInitialized) return;
    if (!isAuthenticated || user?.role !== "ADMIN" || !user?.superAdmin) {
      if (user != null && (user.role !== "ADMIN" || !user.superAdmin)) router.replace("/dashboard");
      return;
    }
    load();
  }, [isInitialized, isAuthenticated, user?.role, user, router, load]);

  const openCreate = () => {
    setEditing(null);
    setFormTitle("");
    setFormSlug("");
    setFormContent("");
    setFormSortOrder(list.length);
    setFormLocale("");
    setDialogOpen(true);
  };

  const openEdit = (doc: DocArticle) => {
    setEditing(doc);
    setFormTitle(doc.title);
    setFormSlug(doc.slug);
    setFormContent(doc.content ?? "");
    setFormSortOrder(doc.sortOrder ?? 0);
    setFormLocale(doc.locale ?? "");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const title = formTitle.trim();
    const slug = formSlug.trim().toLowerCase().replace(/\s+/g, "-");
    if (!title || !slug) {
      toast({ title: t("adminUsers.error"), description: t("adminDocs.errorTitleSlug"), variant: "destructive" });
      return;
    }
    setSaveLoading(true);
    try {
      if (editing) {
        await updateDoc(editing.id, {
          title,
          slug,
          content: formContent.trim(),
          sortOrder: formSortOrder,
          locale: formLocale.trim() || undefined,
        });
        toast({ title: t("adminDocs.updated") });
      } else {
        await createDoc({
          title,
          slug,
          content: formContent.trim(),
          sortOrder: formSortOrder,
          locale: formLocale.trim() || undefined,
        });
        toast({ title: t("adminDocs.created") });
      }
      setEditing(null);
      setDialogOpen(false);
      load();
    } catch (e: unknown) {
      toast({ title: t("adminUsers.error"), description: getApiErrorMessage(e) ?? t("adminUsers.error"), variant: "destructive" });
    } finally {
      setSaveLoading(false);
    }
  };

  const handleToggleActive = async (doc: DocArticle, active: boolean) => {
    setToggleActiveLoading(doc.id);
    try {
      await setDocActive(doc.id, active);
      toast({
        title: active ? t("adminDocs.activated") : t("adminDocs.deactivated"),
      });
      load();
    } catch (e: unknown) {
      toast({
        title: t("adminUsers.error"),
        description: getApiErrorMessage(e) ?? t("adminUsers.error"),
        variant: "destructive",
      });
    } finally {
      setToggleActiveLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleteLoading(true);
    try {
      await deleteDoc(confirmDelete.id);
      toast({ title: t("adminDocs.deleted") });
      setConfirmDelete(null);
      load();
    } catch (e: unknown) {
      toast({
        title: t("adminUsers.error"),
        description: getApiErrorMessage(e) ?? t("adminDocs.errorDelete"),
        variant: "destructive",
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  if (user?.role !== "ADMIN" || !user?.superAdmin) return null;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate}>{t("adminDocs.addItem")}</Button>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded bg-muted" />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>{t("adminDocs.titleCol")}</TableHead>
                <TableHead className="max-w-[200px]">{t("adminDocs.details") ?? "Chi tiết"}</TableHead>
                <TableHead className="w-32">{t("adminDocs.slug")}</TableHead>
                <TableHead className="w-16">{t("adminDocs.language")}</TableHead>
                <TableHead className="w-20">{t("adminDocs.order")}</TableHead>
                <TableHead className="w-24">{t("adminDocs.status")}</TableHead>
                <TableHead className="w-[180px]">{t("adminDocs.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    {t("adminDocs.empty")}
                  </TableCell>
                </TableRow>
              ) : (
                list.map((doc, index) => (
                  <TableRow
                    key={doc.id}
                    className={`cursor-pointer hover:bg-muted/50 ${!doc.active ? inactiveRowClassName : ""}`}
                    onClick={() => openEdit(doc)}
                  >
                    <TableCell className="text-muted-foreground" onClick={(e) => e.stopPropagation()}>{index + 1}</TableCell>
                    <TableCell className="font-medium">{doc.title}</TableCell>
                    <TableCell className="max-w-[200px] text-sm text-muted-foreground truncate" title={doc.content ?? ""}>
                      {doc.content ? (doc.content.length > 80 ? `${doc.content.replace(/\s+/g, " ").slice(0, 80)}…` : doc.content.replace(/\s+/g, " ")) : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground font-mono">{doc.slug}</TableCell>
                    <TableCell className="text-sm">{doc.locale || t("adminDocs.allLocales")}</TableCell>
                    <TableCell>{doc.sortOrder}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getDocStatusClassName(doc.active)}>
                        {doc.active ? t("adminDocs.visible") : t("adminDocs.hidden")}
                      </Badge>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap gap-2">
                        {doc.active ? (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={toggleActiveLoading === doc.id}
                            onClick={() => handleToggleActive(doc, false)}
                          >
                            {toggleActiveLoading === doc.id ? t("common.saving") : t("adminDocs.deactivate")}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            disabled={toggleActiveLoading === doc.id}
                            onClick={() => handleToggleActive(doc, true)}
                          >
                            {toggleActiveLoading === doc.id ? t("common.saving") : t("adminDocs.activate")}
                          </Button>
                        )}
                        {!doc.active && (
                          <Button size="sm" variant="destructive" onClick={() => setConfirmDelete(doc)}>
                            {t("common.delete")}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDialogOpen(false);
            setEditing(null);
            setFormTitle("");
            setFormSlug("");
            setFormContent("");
            setFormLocale("");
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{editing ? t("adminDocs.editDoc") : t("adminDocs.addDoc")}</DialogTitle>
            <DialogDescription className="sr-only">{t("adminDocs.titleLabel")}, {t("adminDocs.slug")}, {t("adminDocs.contentLabel")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 overflow-y-auto min-h-0">
            <div className="space-y-1">
              <Label>{t("adminDocs.titleLabel")}</Label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder={t("adminDocs.titlePlaceholder")}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("adminDocs.slugLabel")}</Label>
              <Input
                value={formSlug}
                onChange={(e) => setFormSlug(e.target.value)}
                placeholder={t("adminDocs.slugPlaceholder")}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("adminDocs.languageLabel")}</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                value={formLocale}
                onChange={(e) => setFormLocale(e.target.value)}
              >
                <option value="">{t("adminDocs.allLocalesOption")}</option>
                <option value="vi">{t("adminDocs.localeVi")}</option>
                <option value="en">{t("adminDocs.localeEn")}</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t("adminDocs.orderLabel")}</Label>
              <Input
                type="number"
                value={formSortOrder}
                onChange={(e) => setFormSortOrder(parseInt(e.target.value, 10) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("adminDocs.contentLabel")}</Label>
              <textarea
                className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                placeholder={t("adminDocs.contentPlaceholder")}
              />
              <p className="text-xs text-muted-foreground">{t("adminDocs.contentHintViOnly")}</p>
            </div>
          </div>
          <div className="flex gap-2 justify-end pt-4 border-t shrink-0">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleSave} disabled={saveLoading}>
              {saveLoading ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title={t("adminDocs.deleteDoc")}
        description={confirmDelete ? t("adminDocs.deleteConfirm", { title: confirmDelete.title }) : ""}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        variant="destructive"
        loading={deleteLoading}
        onConfirm={handleDelete}
      />
    </div>
  );
}
