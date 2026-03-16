# Quản lý state (frontend)

## Nên dùng gì?

- **Dữ liệu từ API (server state):** dùng **React Query** (`@tanstack/react-query`).
  - Cache, refetch, loading/error, invalidation sau khi tạo/sửa/xóa.
  - Ví dụ: danh sách request, user, workflow, profile.
- **State chỉ ở client (UI, auth token, preference):** có thể dùng **Zustand** (đã có trong project) hoặc **React Context** (như `AuthProvider`, `LocaleProvider`).

## React Query

- Đã bọc app bằng `QueryProvider` trong `app/layout.tsx`.
- Dùng `useQuery` cho GET (cache + refetch), `useMutation` cho POST/PUT/DELETE (sau đó `queryClient.invalidateQueries` để cập nhật danh sách).
- Ví dụ:

```ts
import { useQuery } from "@tanstack/react-query";
import { getAdminUsers } from "@/lib/api/admin";

// Trong component
const { data, isLoading, error, refetch } = useQuery({
  queryKey: ["admin", "users", { page, role: roleFilter }],
  queryFn: () => getAdminUsers({ page, size: 10, role: roleFilter === "_all" ? undefined : roleFilter }),
});
```

## Zustand

- Đã cài `zustand`. Dùng khi cần store nhỏ, global, không xuất phát từ API (ví dụ: sidebar mở/đóng, theme, hoặc state tạm không cần cache refetch).
