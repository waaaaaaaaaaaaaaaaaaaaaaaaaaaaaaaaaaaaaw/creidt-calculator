import { apiAddress, getToken } from "./api.js";

const dictionaryApi = (table) => {
  const route = `${apiAddress}/${table}`;

  const send = async (url, method = "GET", body) => {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: body && JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error((await res.json()).message);
    }

    return res;
  };

  return {
    list: async () => (await send(`${route}?order=name`)).json(),
    add: (record) => send(route, "POST", record),
    update: (id, changes) => send(`${route}?id=eq.${id}`, "PATCH", changes),
    remove: (id) => send(`${route}?id=eq.${id}`, "DELETE"),
  };
};

export const creditProgramsApi = dictionaryApi("credit_programs");
export const paymentTypesApi = dictionaryApi("payment_types");

export const dictionaries = [
  { key: "credit_programs", title: "Кредитные программы", api: creditProgramsApi },
  { key: "payment_types", title: "Типы платежей", api: paymentTypesApi },
];
