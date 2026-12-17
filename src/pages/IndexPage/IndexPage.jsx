import { useEffect, useState } from "react";

import Button from "../../components/Button/Button.jsx";
import EditPanel from "../../components/EditPanel/EditPanel.jsx";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import SelectTable from "../../components/SelectTable/SelectTable.jsx";
import {
  createCalculation,
  deleteCalculation,
  getCalculations,
  requestApi,
  updateCalculation,
} from "../../utils/api/calculations.js";
import { calculateMonthlyPayment } from "../../utils/creditMath.js";

import "./styles.css";

const EMPTY_FORM = {
  title: "",
  program_id: "",
  payment_type_id: "",
  amount: "",
  term_months: "",
  annual_rate: "15",
  calc_date: new Date().toISOString().slice(0, 10),
};

async function fetchAllPageData() {
  const [calcRows, progRows, typeRows] = await Promise.all([
    getCalculations(),
    requestApi("/credit_programs?select=id,name&order=id.asc"),
    requestApi("/payment_types?select=id,name&order=id.asc"),
  ]);

  return {
    items: Array.isArray(calcRows) ? calcRows : [],
    programs: Array.isArray(progRows) ? progRows : [],
    paymentTypes: Array.isArray(typeRows) ? typeRows : [],
  };
}

function IndexPage() {
  const [items, setItems] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [paymentTypes, setPaymentTypes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errorText, setErrorText] = useState("");
  const [filterText, setFilterText] = useState("");

  useEffect(() => {
    let active = true;

    fetchAllPageData()
      .then((data) => {
        if (!active) {
          return;
        }

        setItems(data.items);
        setPrograms(data.programs);
        setPaymentTypes(data.paymentTypes);
        setErrorText("");
      })
      .catch((err) => {
        if (active) {
          setErrorText(err?.message || "Не удалось загрузить данные");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function reloadPageData() {
    const data = await fetchAllPageData();

    setItems(data.items);
    setPrograms(data.programs);
    setPaymentTypes(data.paymentTypes);
  }

  function handleSelectRow(id) {
    const row = items.find((item) => item.id === id);

    if (!row) {
      return;
    }

    setSelectedId(row.id);
    setForm({
      title: row.title ?? "",
      program_id: String(row.program_id ?? ""),
      payment_type_id: String(row.payment_type_id ?? ""),
      amount: String(row.amount ?? ""),
      term_months: String(row.term_months ?? ""),
      annual_rate: String(row.annual_rate ?? "15"),
      calc_date: row.calc_date ?? new Date().toISOString().slice(0, 10),
    });
    setErrorText("");
  }

  function validateForm() {
    if (!form.title.trim()) {
      return "Укажите название расчёта";
    }

    if (!form.program_id || !form.payment_type_id) {
      return "Выберите кредитную программу и тип платежа";
    }

    if (Number(form.amount) <= 0) {
      return "Сумма кредита должна быть больше 0";
    }

    if (Number(form.term_months) <= 0 || Number(form.term_months) > 360) {
      return "Срок должен быть от 1 до 360 месяцев";
    }

    return "";
  }

  async function handleSave(event) {
    if (event?.preventDefault) {
      event.preventDefault();
    }

    const validationError = validateForm();

    if (validationError) {
      setErrorText(validationError);

      return;
    }

    const payload = {
      title: form.title.trim(),
      program_id: Number(form.program_id),
      payment_type_id: Number(form.payment_type_id),
      amount: Number(form.amount),
      term_months: Number(form.term_months),
      annual_rate: Number(form.annual_rate) || 15,
      calc_date: form.calc_date,
    };

    try {
      setErrorText("");

      if (selectedId) {
        await updateCalculation(selectedId, payload);
      } else {
        await createCalculation(payload);
      }

      setSelectedId(null);
      setForm(EMPTY_FORM);
      await reloadPageData();
    } catch (err) {
      setErrorText(err?.message || "Ошибка сохранения записи");
    }
  }

  async function handleDelete(id) {
    if (!id) {
      setErrorText("Сначала выберите расчёт в таблице");

      return;
    }

    try {
      setErrorText("");
      await deleteCalculation(id);

      if (selectedId === id) {
        setSelectedId(null);
        setForm(EMPTY_FORM);
      }

      await reloadPageData();
    } catch (err) {
      setErrorText(err?.message || "Ошибка удаления записи");
    }
  }

  const filteredItems = items.filter((row) => {
    if (!filterText.trim()) {
      return true;
    }

    const q = filterText.toLowerCase();

    return (
      String(row.title ?? "")
        .toLowerCase()
        .includes(q) ||
      String(row.credit_programs?.name ?? "")
        .toLowerCase()
        .includes(q) ||
      String(row.payment_types?.name ?? "")
        .toLowerCase()
        .includes(q)
    );
  });

  const tableItems = filteredItems.map((row) => {
    const monthly = calculateMonthlyPayment(row.amount, row.term_months, row.annual_rate);
    const progName = row.credit_programs?.name ?? row.program_id;
    const typeName = row.payment_types?.name ?? row.payment_type_id;

    return {
      id: row.id,
      label: `${row.title} · ${progName} · ${typeName} · ${Number(row.amount).toLocaleString("ru-RU")} ₽ · ${row.term_months} мес. (${row.annual_rate}%) — ${Number(monthly).toLocaleString("ru-RU")} ₽/мес. [${row.calc_date}]`,
    };
  });

  const amountNum = Math.max(0, Number(form.amount) || 0);
  const termNum = Math.max(0, Number(form.term_months) || 0);
  const previewPayment = Number(calculateMonthlyPayment(form.amount, form.term_months, form.annual_rate)) || 0;
  const totalPayout = previewPayment > 0 && termNum > 0 ? Math.round(previewPayment * termNum) : 0;
  const overpayment = Math.max(0, totalPayout - amountNum);
  const principalPercent = totalPayout > 0 ? Math.min(100, Math.round((amountNum / totalPayout) * 100)) : 100;

  return (
    <PageLayout title="Кредитный калькулятор">
      <div className="calc-page">
        <div className="calc-hero-grid">
          <div className="hero-card hero-card-accent">
            <span className="hero-label">Ежемесячный платёж</span>
            <div className="hero-value">
              {previewPayment.toLocaleString("ru-RU")} <span>₽/мес.</span>
            </div>
            <span className="hero-hint">{selectedId ? `Расчёт #${selectedId}` : "Предпросмотр текущего расчёта"}</span>
          </div>

          <div className="hero-card">
            <span className="hero-label">Переплата по процентам</span>
            <div className="hero-value">{overpayment.toLocaleString("ru-RU")} ₽</div>
            <div className="ratio-bar" title={`Тело кредита: ${principalPercent}%`}>
              <div className="ratio-bar-fill" style={{ width: `${principalPercent}%` }} />
            </div>
            <span className="hero-hint">
              Основной долг {principalPercent}% · Проценты {100 - principalPercent}%
            </span>
          </div>

          <div className="hero-card">
            <span className="hero-label">Общая сумма выплат</span>
            <div className="hero-value">{totalPayout.toLocaleString("ru-RU")} ₽</div>
            <span className="hero-hint">Сохранённых расчётов в базе: {items.length}</span>
          </div>
        </div>

        <div className="calc-toolbar">
          <div className="search-wrapper">
            <svg
              className="search-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              className="calc-search"
              type="text"
              placeholder="Найти расчёт по названию, программе или типу платежа..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
            />
          </div>

          <Button
            className="calc-btn-primary"
            type="button"
            onClick={() => {
              setSelectedId(null);
              setForm(EMPTY_FORM);
              setErrorText("");
            }}
          >
            + Новый расчёт
          </Button>
        </div>

        {errorText && <div className="calc-error">{errorText}</div>}

        <div className="calc-workspace">
          <div className="calc-table-card">
            <div className="section-header">
              <div>
                <h3 className="section-title">История расчётов</h3>
                <p className="section-subtitle">Нажмите на любую строку, чтобы изменить параметры</p>
              </div>
              <span className="count-pill">{filteredItems.length}</span>
            </div>

            <div className="table-scroll">
              <SelectTable
                title="Сохранённые расчёты"
                items={tableItems}
                currentId={selectedId}
                onSelect={handleSelectRow}
              />
            </div>
          </div>

          <div className="calc-panel-card">
            <EditPanel
              title={selectedId ? `Редактирование #${selectedId}` : "Параметры кредита"}
              onSave={handleSave}
              onDelete={() => handleDelete(selectedId)}
            >
              <form onSubmit={handleSave} className="calc-form">
                <label className="calc-field">
                  <span>Название расчёта</span>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Например, Квартира у парка"
                  />
                </label>

                <label className="calc-field">
                  <span>Кредитная программа</span>
                  <select value={form.program_id} onChange={(e) => setForm({ ...form, program_id: e.target.value })}>
                    <option value="">Выберите программу</option>
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="calc-field">
                  <span>Тип платежа</span>
                  <select
                    value={form.payment_type_id}
                    onChange={(e) => setForm({ ...form, payment_type_id: e.target.value })}
                  >
                    <option value="">Выберите тип платежа</option>
                    {paymentTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="calc-field">
                  <span>Сумма кредита (₽)</span>
                  <input
                    type="number"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="1 500 000"
                  />
                </label>

                <div className="calc-field-row">
                  <label className="calc-field">
                    <span>Срок (мес.)</span>
                    <input
                      type="number"
                      value={form.term_months}
                      onChange={(e) => setForm({ ...form, term_months: e.target.value })}
                      placeholder="36"
                    />
                  </label>

                  <label className="calc-field">
                    <span>Ставка (% год.)</span>
                    <input
                      type="number"
                      value={form.annual_rate}
                      onChange={(e) => setForm({ ...form, annual_rate: e.target.value })}
                      placeholder="15"
                    />
                  </label>
                </div>

                <label className="calc-field">
                  <span>Дата расчёта</span>
                  <input
                    type="date"
                    value={form.calc_date}
                    onChange={(e) => setForm({ ...form, calc_date: e.target.value })}
                  />
                </label>

                <div className="calc-preview-box">
                  <div>
                    <div className="calc-preview-label">Ежемесячный платёж</div>
                    <div className="calc-preview-sub">Переплата: {overpayment.toLocaleString("ru-RU")} ₽</div>
                  </div>
                  <div className="calc-preview-value">{previewPayment.toLocaleString("ru-RU")} ₽</div>
                </div>
              </form>
            </EditPanel>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}

export default IndexPage;