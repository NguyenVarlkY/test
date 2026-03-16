import { create } from "zustand";
import { getCurrentUser, updateCurrentUser, changePassword, type UserProfile } from "@/lib/api/users";
import { getDepartments, getJobTitles, type Department, type JobTitle } from "@/lib/api/admin";

type ProfileLookups = {
  departments: Department[];
  jobTitles: JobTitle[];
};

type ProfileStoreState = {
  profile: UserProfile | null;
  lookups: ProfileLookups;
  loading: boolean;
  saving: boolean;
  passwordSaving: boolean;
  lastError: string | null;

  fetchAll: () => Promise<void>;
  saveProfile: (payload: Parameters<typeof updateCurrentUser>[0]) => Promise<UserProfile>;
  changePassword: (payload: { currentPassword: string; newPassword: string }) => Promise<void>;
};

export const useProfileStore = create<ProfileStoreState>((set) => ({
  profile: null,
  lookups: { departments: [], jobTitles: [] },
  loading: false,
  saving: false,
  passwordSaving: false,
  lastError: null,

  fetchAll: async () => {
    set({ loading: true, lastError: null });
    try {
      const [profile, departments, jobTitles] = await Promise.all([
        getCurrentUser(),
        getDepartments().catch(() => []),
        getJobTitles().catch(() => []),
      ]);
      set({ profile, lookups: { departments, jobTitles }, loading: false });
    } catch (e: unknown) {
      const msg =
        (typeof e === "object" && e && "response" in e && (e as { response?: { data?: { message?: string } }; message?: unknown }).response?.data?.message) ||
        (typeof e === "object" && e && "message" in e && String((e as { response?: { data?: { message?: string } }; message?: unknown }).message)) ||
        "Failed";
      set({ loading: false, lastError: String(msg) });
    }
  },

  saveProfile: async (payload) => {
    set({ saving: true, lastError: null });
    try {
      const updated = await updateCurrentUser(payload);
      set({ profile: updated, saving: false });
      return updated;
    } catch (e: unknown) {
      const msg =
        (typeof e === "object" && e && "response" in e && (e as { response?: { data?: { message?: string } }; message?: unknown }).response?.data?.message) ||
        (typeof e === "object" && e && "message" in e && String((e as { response?: { data?: { message?: string } }; message?: unknown }).message)) ||
        "Failed";
      set({ saving: false, lastError: String(msg) });
      throw e;
    }
  },

  changePassword: async (payload) => {
    set({ passwordSaving: true, lastError: null });
    try {
      await changePassword(payload);
      set({ passwordSaving: false });
    } catch (e: unknown) {
      const msg =
        (typeof e === "object" && e && "response" in e && (e as { response?: { data?: { message?: string } }; message?: unknown }).response?.data?.message) ||
        (typeof e === "object" && e && "message" in e && String((e as { response?: { data?: { message?: string } }; message?: unknown }).message)) ||
        "Failed";
      set({ passwordSaving: false, lastError: String(msg) });
      throw e;
    }
  },
}));

