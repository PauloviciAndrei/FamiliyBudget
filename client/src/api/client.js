async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return body;
}

export function makeResource(name) {
  return {
    list: (query = "") => request(`/${name}${query}`),
    get: (id) => request(`/${name}/${id}`),
    create: (data) => request(`/${name}`, { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/${name}/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id) => request(`/${name}/${id}`, { method: "DELETE" }),
  };
}

export const members = makeResource("members");
export const categories = makeResource("categories");
export const transactions = makeResource("transactions");

export const analytics = {
  settlement: (memberId, month, year) =>
    request(`/settlement?memberId=${memberId}&month=${month}&year=${year}`),
  monthlyReport: (month, year) => request(`/reports/monthly?month=${month}&year=${year}`),
  dashboard: (month, year) => request(`/dashboard?month=${month}&year=${year}`),
};
