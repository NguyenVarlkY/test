import { create } from "zustand";
import {
  changeUserRole,
  createDepartment,
  createJobTitle,
  createUser,
  deleteDepartment,
  deleteJobTitle,
  deleteUser,
  getAdminUsers,
  getDepartments,
  getJobTitles,
  toggleUserActive,
  updateDepartment,
  updateJobTitle,
  updateUserAdmin,
  type Department,
  type JobTitle,
  type Paginated,
  type RoleType,
  type UpdateUserAdminPayload,
  type UserResponse,
  resetUserPassword,
} from "@/lib/api/admin";

type UsersTabState = {
  page: number;
  size: number;
  q: string;
  roleFilter: RoleType | "_all";
  activeFilter: boolean | "_all";
  data: Paginated<UserResponse> | null;
  loading: boolean;
};

type LookupsState = {
  departments: Department[];
  jobTitles: JobTitle[];
};

type AdminUsersStoreState = {
  // Users tab
  users: UsersTabState;
  detailUser: UserResponse | null;

  // Lookups tabs
  lookups: LookupsState;

  // Global error (optional)
  lastError: string | null;

  // --- Actions: setters ---
  setUsersQuery: (q: string) => void;
  setUsersPage: (page: number) => void;
  setUsersRoleFilter: (role: RoleType | "_all") => void;
  setUsersActiveFilter: (active: boolean | "_all") => void;
  setDetailUser: (u: UserResponse | null) => void;

  // --- Actions: API ---
  fetchUsers: (opts?: { page?: number }) => Promise<void>;
  refreshLookups: () => Promise<void>;

  changeRole: (userId: string, role: RoleType) => Promise<UserResponse>;
  toggleActive: (userId: string) => Promise<UserResponse>;
  createNewUser: (payload: { email: string; fullName: string; role: RoleType; departmentId?: string; jobTitleId?: string }) => Promise<UserResponse>;
  saveUserAdmin: (userId: string, payload: UpdateUserAdminPayload) => Promise<UserResponse>;
  deactivateUser: (userId: string) => Promise<void>;
  removeUserFromList: (userId: string) => void;
  resetPassword: (userId: string, newPassword: string) => Promise<void>;

  saveDepartment: (payload: { id?: string; code: string; name: string }) => Promise<Department>;
  deleteDepartmentById: (id: string) => Promise<void>;

  saveJobTitle: (payload: { id?: string; code: string; name: string }) => Promise<JobTitle>;
  deleteJobTitleById: (id: string) => Promise<void>;
};

export const useAdminUsersStore = create<AdminUsersStoreState>((set, get) => ({
  users: {
    page: 0,
    size: 10,
    q: "",
    roleFilter: "_all",
    activeFilter: "_all",
    data: null,
    loading: false,
  },
  detailUser: null,
  lookups: { departments: [], jobTitles: [] },
  lastError: null,

  setUsersQuery: (q) => set((s) => ({ users: { ...s.users, q } })),
  setUsersPage: (page) => set((s) => ({ users: { ...s.users, page } })),
  setUsersRoleFilter: (roleFilter) => set((s) => ({ users: { ...s.users, roleFilter } })),
  setUsersActiveFilter: (activeFilter) => set((s) => ({ users: { ...s.users, activeFilter } })),
  setDetailUser: (detailUser) => set({ detailUser }),

  fetchUsers: async (opts) => {
    const { users } = get();
    const page = opts?.page ?? users.page;
    set((s) => ({ users: { ...s.users, loading: true }, lastError: null }));
    try {
      const res = await getAdminUsers({
        page,
        size: users.size,
        q: users.q.trim() ? users.q.trim() : undefined,
        role: users.roleFilter === "_all" ? undefined : users.roleFilter,
        active: users.activeFilter === "_all" ? undefined : users.activeFilter,
      });
      set((s) => ({ users: { ...s.users, data: res, page, loading: false } }));
    } catch (e: unknown) {
      const msg =
        (typeof e === "object" && e && "response" in e && (e as { response?: { data?: { message?: string } } }).response?.data?.message) ||
        (typeof e === "object" && e && "message" in e && String((e as { message?: unknown }).message)) ||
        "Failed";
      set((s) => ({ users: { ...s.users, loading: false }, lastError: String(msg) }));
    }
  },

  refreshLookups: async () => {
    set({ lastError: null });
    try {
      const [departments, jobTitles] = await Promise.all([
        getDepartments().catch(() => []),
        getJobTitles().catch(() => []),
      ]);
      set({ lookups: { departments, jobTitles } });
    } catch (e: unknown) {
      const msg =
        (typeof e === "object" && e && "response" in e && (e as { response?: { data?: { message?: string } } }).response?.data?.message) ||
        (typeof e === "object" && e && "message" in e && String((e as { message?: unknown }).message)) ||
        "Failed";
      set({ lastError: String(msg) });
    }
  },

  changeRole: async (userId, role) => {
    const updated = await changeUserRole(userId, role);
    // Refresh list if available
    const state = get();
    if (state.users.data) {
      set((s) => ({
        users: {
          ...s.users,
          data: { ...s.users.data!, content: s.users.data!.content.map((u) => (u.id === updated.id ? updated : u)) },
        },
      }));
    }
    // Update detail if needed
    set((s) => ({ detailUser: s.detailUser?.id === updated.id ? updated : s.detailUser }));
    return updated;
  },

  toggleActive: async (userId) => {
    const updated = await toggleUserActive(userId);
    set((s) => ({ detailUser: s.detailUser?.id === updated.id ? updated : s.detailUser }));
    await get().fetchUsers();
    return updated;
  },

  createNewUser: async (payload) => {
    const created = await createUser(payload as any);
    // easiest: refetch page 0 after create
    await get().fetchUsers({ page: 0 });
    return created;
  },

  saveUserAdmin: async (userId, payload) => {
    const updated = await updateUserAdmin(userId, payload);
    set((s) => ({ detailUser: s.detailUser?.id === updated.id ? updated : s.detailUser }));
    await get().fetchUsers();
    return updated;
  },

  resetPassword: async (userId, newPassword) => {
    await resetUserPassword(userId, newPassword);
  },

  deactivateUser: async (userId) => {
    await deleteUser(userId);
    await get().fetchUsers();
  },

  removeUserFromList: (userId) => {
    set((s) => ({
      users: {
        ...s.users,
        data: s.users.data
          ? { ...s.users.data, content: s.users.data.content.filter((u) => u.id !== userId), totalElements: Math.max(0, (s.users.data.totalElements ?? 1) - 1) }
          : null,
      },
    }));
  },

  saveDepartment: async ({ id, code, name }) => {
    const saved = id ? await updateDepartment(id, { code, name }) : await createDepartment({ code, name });
    await get().refreshLookups();
    return saved;
  },
  deleteDepartmentById: async (id) => {
    await deleteDepartment(id);
    await get().refreshLookups();
  },

  saveJobTitle: async ({ id, code, name }) => {
    const saved = id ? await updateJobTitle(id, { code, name }) : await createJobTitle({ code, name });
    await get().refreshLookups();
    return saved;
  },
  deleteJobTitleById: async (id) => {
    await deleteJobTitle(id);
    await get().refreshLookups();
  },
}));

