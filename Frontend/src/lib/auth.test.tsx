import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { getAccessToken, setAccessToken } from "./api";
import { AuthProvider, useAuth } from "./auth";
import type { AuthUser } from "./types";
import { API, server } from "@/test/server";

const baseUser: AuthUser = {
  id: 1,
  username: "admin",
  email: "admin@example.org",
  full_name: "Admin",
  phone: "",
  role: "ADMIN_MVUGIRA",
  organization: null,
  organization_name: null,
  is_active: true,
  is_staff: false,
  is_admin_mvugira: true,
  date_joined: "2026-12-01T00:00:00Z",
};

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;

function noSession() {
  return http.post(`${API}/auth/token/refresh/`, () =>
    HttpResponse.json({ detail: "absent" }, { status: 401 }),
  );
}

afterEach(() => {
  setAccessToken(null);
});

describe("AuthProvider", () => {
  it("login() garde le jeton en mémoire seulement", async () => {
    server.use(
      noSession(),
      http.post(`${API}/auth/token/`, () => HttpResponse.json({ access: "tok", user: baseUser })),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(() => result.current.login("admin", "secret"));

    expect(getAccessToken()).toBe("tok");
    expect(result.current.user?.username).toBe("admin");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("restaure la session au montage grâce au cookie, sans login", async () => {
    server.use(
      http.post(`${API}/auth/token/refresh/`, () => HttpResponse.json({ access: "fresh" })),
      http.get(`${API}/auth/me/`, ({ request }) =>
        request.headers.get("Authorization") === "Bearer fresh"
          ? HttpResponse.json(baseUser)
          : HttpResponse.json({}, { status: 401 }),
      ),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user?.username).toBe("admin");
    expect(result.current.isAdmin).toBe(true);
  });

  it("is_staff seul ne rend pas admin", async () => {
    server.use(
      http.post(`${API}/auth/token/refresh/`, () => HttpResponse.json({ access: "fresh" })),
      http.get(`${API}/auth/me/`, () =>
        HttpResponse.json({
          ...baseUser,
          role: "PARTNER",
          is_staff: true,
          is_admin_mvugira: false,
        }),
      ),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.user).not.toBeNull());
    expect(result.current.isAdmin).toBe(false);
  });

  it("logout() appelle l'API et vide la session même si elle répond 500", async () => {
    let logoutCalls = 0;
    server.use(
      http.post(`${API}/auth/token/refresh/`, () => HttpResponse.json({ access: "fresh" })),
      http.get(`${API}/auth/me/`, () => HttpResponse.json(baseUser)),
      http.post(`${API}/auth/logout/`, () => {
        logoutCalls += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.user).not.toBeNull());

    await act(() => result.current.logout());

    expect(logoutCalls).toBe(1);
    expect(result.current.user).toBeNull();
    expect(getAccessToken()).toBeNull();
  });
});
