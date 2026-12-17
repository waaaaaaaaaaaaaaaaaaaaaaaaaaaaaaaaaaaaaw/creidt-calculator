import { apiAddress, getToken } from "./api.js";

const TABLE = "loan_calculations";

export async function requestApi(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${apiAddress}${path}`, { ...options, headers });

  if (!response.ok) {
    let message = `Ошибка HTTP ${response.status}`;

    try {
      const errData = await response.json();
      message = errData.message || message;
    } catch {
      // тело ответа не в JSON
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function getCalculations() {
  return requestApi(`/${TABLE}?select=*,credit_programs(name),payment_types(name)&order=id.desc`);
}

export async function createCalculation(payload) {
  return requestApi(`/${TABLE}`, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(payload),
  });
}

export async function updateCalculation(id, payload) {
  return requestApi(`/${TABLE}?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(payload),
  });
}

export async function deleteCalculation(id) {
  return requestApi(`/${TABLE}?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}
