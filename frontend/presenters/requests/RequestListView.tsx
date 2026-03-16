import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getRequestStatusClassName, getRequestTypeClassName } from "@/lib/statusStyles";
import type { RequestResponse, RequestStatus } from "@/lib/api/requests";
import type { RequestSort } from "@/hooks/useRequests";

type TFunc = (key: string, params?: Record<string, string | number>) => string;

interface Props {
  t: TFunc;
  mode: "all" | "mine";
  searchRef: React.RefObject<HTMLInputElement | null>;
  statusFilter: RequestStatus | "_all";
  typeFilter: string;
  requestTypes?: string[];
  createdFrom: string;
  createdTo: string;
  approvedFrom: string;
  approvedTo: string;
  sortBy: RequestSort;
  onSortChange: (v: RequestSort) => void;
  onStatusFilterChange: (v: RequestStatus | "_all") => void;
  onTypeFilterChange: (v: string) => void;
  onCreatedFromChange: (v: string) => void;
  onCreatedToChange: (v: string) => void;
  onApprovedFromChange: (v: string) => void;
  onApprovedToChange: (v: string) => void;
  onSearch: () => void;
  onModeChange: (mode: "all" | "mine") => void;
  requests: RequestResponse[];
  page: number;
  pageSize: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onCreateRequest: () => void;
  onOpenRequest: (id: string) => void;
  onExportExcel?: () => void;
}

const STATUSES: RequestStatus[] = ["DRAFT", "PENDING", "APPROVED", "REJECTED", "CANCELLED"];

const SORT_OPTIONS: { value: RequestSort; labelKey: string }[] = [
  { value: "createdAt,desc", labelKey: "requests.sortNewest" },
  { value: "title,asc", labelKey: "requests.sortAZ" },
  { value: "title,desc", labelKey: "requests.sortZA" },
];

export function RequestListView({
  t,
  mode,
  searchRef,
  statusFilter,
  typeFilter,
  requestTypes = [],
  createdFrom,
  createdTo,
  approvedFrom,
  approvedTo,
  sortBy,
  onSortChange,
  onStatusFilterChange,
  onTypeFilterChange,
  onCreatedFromChange,
  onCreatedToChange,
  onApprovedFromChange,
  onApprovedToChange,
  onSearch,
  onModeChange,
  requests,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onCreateRequest,
  onOpenRequest,
  onExportExcel,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={mode === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => onModeChange("all")}
          >
            {t("requests.all")}
          </Button>
          <Button
            variant={mode === "mine" ? "default" : "outline"}
            size="sm"
            onClick={() => onModeChange("mine")}
          >
            {t("requests.mine")}
          </Button>
          <Input
            ref={searchRef}
            placeholder={t("requests.searchPlaceholder") || "Search by title..."}
            className="w-48"
            defaultValue=""
            onKeyDown={(e) => e.key === "Enter" && onSearch()}
          />
          <Select value={statusFilter} onValueChange={(v) => onStatusFilterChange(v as RequestStatus | "_all")}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder={t("requests.status") || "Status"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">{t("common.all") || "All"}</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{t(`status.${s}`) || s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
            <Select
              value={typeFilter || "_all"}
              onValueChange={(v) => onTypeFilterChange(v === "_all" ? "" : v)}
            >
              <SelectTrigger className="w-36">
                <SelectValue placeholder={t("requests.type") || "Loại request"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_all">{t("common.all") || "All"}</SelectItem>
                {requestTypes.map((rt) => (
                  <SelectItem key={rt} value={rt}>{t(`requestType.${rt}`) ?? rt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground text-xs whitespace-nowrap">{t("requests.dateCreated") || "Ngày tạo"}</span>
              <Input type="date" value={createdFrom} onChange={(e) => onCreatedFromChange(e.target.value)} className="w-36 h-9" />
              <span className="text-muted-foreground">–</span>
              <Input type="date" value={createdTo} onChange={(e) => onCreatedToChange(e.target.value)} className="w-36 h-9" />
            </div>
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground text-xs whitespace-nowrap">{t("requests.dateApproved") || "Ngày duyệt"}</span>
              <Input type="date" value={approvedFrom} onChange={(e) => onApprovedFromChange(e.target.value)} className="w-36 h-9" />
              <span className="text-muted-foreground">–</span>
              <Input type="date" value={approvedTo} onChange={(e) => onApprovedToChange(e.target.value)} className="w-36 h-9" />
            </div>
          <Select value={sortBy} onValueChange={(v) => onSortChange(v as RequestSort)}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder={t("requests.sort") || "Sort"} />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {t(opt.labelKey) || opt.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={onSearch}>
            {t("common.search") || "Search"}
          </Button>
        </div>
        <div className="flex gap-2">
          {onExportExcel && (
            <Button size="sm" variant="outline" onClick={onExportExcel}>
              {t("requests.exportExcel")}
            </Button>
          )}
          <Button size="sm" onClick={onCreateRequest}>
            {t("requests.createRequest")}
          </Button>
        </div>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">{t("common.stt") || "STT"}</TableHead>
              <TableHead>{t("requests.titleCol")}</TableHead>
              <TableHead>{t("requests.type")}</TableHead>
              <TableHead>{t("requests.creator")}</TableHead>
              <TableHead>{t("requests.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-8 text-center text-muted-foreground"
                >
                  {t("requests.noRequests")}
                </TableCell>
              </TableRow>
            ) : (
              requests.map((item, index) => (
                <TableRow
                  key={item.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => onOpenRequest(item.id)}
                >
                  <TableCell className="w-12 text-center text-muted-foreground">
                    {(page * pageSize) + index + 1}
                  </TableCell>
                  <TableCell className="font-medium">
                    {item.title}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getRequestTypeClassName(item.requestType || "")}>
                      {t(`requestType.${item.requestType}`) || item.requestType || "—"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span>{item.createdByName}</span>
                      <span className="text-xs text-muted-foreground">
                        {item.createdByEmail}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getRequestStatusClassName(item.status)}>
                      {t(`status.${item.status}`) || item.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {t("common.page")} {page + 1}/{totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page === 0}
              onClick={() => onPageChange(page - 1)}
            >
              {t("common.previous")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              {t("common.next")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

