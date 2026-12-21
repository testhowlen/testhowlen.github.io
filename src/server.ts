import express from "express";
import cors from "cors";
import { readSheet, appendRow, updateCell } from "./db.js";

const app = express();
app.use(cors());
app.use(express.json());

// Получить товары
app.get("/api/products", async (req, res) => {
  try {
    const rows = await readSheet("Products");
    const headers = rows[0];
    const products = rows.slice(1).map(r => {
      const obj: any = {};
      headers.forEach((h, i) => obj[h] = r[i]);
      return { ...obj, price: Number(obj.price), rating: Number(obj.rating) };
    });
    res.json(products);
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message ?? String(e) });
  }
});

// Добавить товар
app.post("/api/products", async (req, res) => {
  try {
    const { name, price, icon, category, description } = req.body;
    const rows = await readSheet("Products");
    const newId = rows.length;
    await appendRow("Products", [
      String(newId), name, String(price), icon || "🎁",
      category || "Разное", "4.5", description || ""
    ]);
    res.status(201).json({ id: newId });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message ?? String(e) });
  }
});

// Обновить товар
app.put("/api/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, price, icon, category, description } = req.body;
    const rows = await readSheet("Products");
    const rowIndex = rows.findIndex(r => Number(r[0]) === id);
    if (rowIndex === -1) return res.status(404).json({ error: "Товар не найден" });
    const sheetRow = rowIndex + 1;
    await updateCell("Products", `B${sheetRow}`, name);
    await updateCell("Products", `C${sheetRow}`, String(price));
    await updateCell("Products", `D${sheetRow}`, icon || "🎁");
    await updateCell("Products", `E${sheetRow}`, category || "Разное");
    await updateCell("Products", `G${sheetRow}`, description || "");
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e?.message ?? String(e) });
  }
});

// Удалить товар
app.delete("/api/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const rows = await readSheet("Products");
    const rowIndex = rows.findIndex(r => Number(r[0]) === id);
    if (rowIndex === -1) return res.status(404).json({ error: "Товар не найден" });
    const sheetRow = rowIndex + 1;
    await updateCell("Products", `A${sheetRow}`, "");
    await updateCell("Products", `B${sheetRow}`, "");
    await updateCell("Products", `C${sheetRow}`, "");
    await updateCell("Products", `D${sheetRow}`, "");
    await updateCell("Products", `E${sheetRow}`, "");
    await updateCell("Products", `F${sheetRow}`, "");
    await updateCell("Products", `G${sheetRow}`, "");
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e?.message ?? String(e) });
  }
});

// Регистрация
app.post("/api/register", async (req, res) => {
  const { login, password } = req.body;
  try {
    const rows = await readSheet("Users");
    const exists = rows.slice(1).some(r => r[1] === login);
    if (exists) return res.status(400).json({ error: "Логин занят" });
    const newId = rows.length;
    await appendRow("Users", [String(newId), login, password, "user"]);
    res.status(201).json({ id: newId, login, role: "user" });
  } catch (e: any) {
    res.status(500).json({ error: e?.message ?? String(e) });
  }
});

// Вход
app.post("/api/login", async (req, res) => {
  const { login, password } = req.body;
  const rows = await readSheet("Users");
  const found = rows.slice(1).find(r => r[1] === login && r[2] === password);
  if (found) res.json({ id: Number(found[0]), login: found[1], role: found[3] });
  else res.status(401).json({ error: "Неверный логин или пароль" });
});

// Все пользователи
app.get("/api/users", async (req, res) => {
  const rows = await readSheet("Users");
  const users = rows.slice(1).map(r => ({ id: Number(r[0]), login: r[1], role: r[3] }));
  res.json(users);
});

// Сменить роль
app.patch("/api/users/:login/role", async (req, res) => {
  const { role } = req.body;
  const rows = await readSheet("Users");
  const rowIndex = rows.findIndex(r => r[1] === req.params.login);
  if (rowIndex === -1) return res.status(404).json({ error: "Пользователь не найден" });
  const sheetRow = rowIndex + 1;
  await updateCell("Users", `D${sheetRow}`, role);
  res.json({ ok: true });
});

// Создать заказ
app.post("/api/orders", async (req, res) => {
  const { user, items, total, address, payment } = req.body;
  const rows = await readSheet("Orders");
  const newId = rows.length;
  await appendRow("Orders", [
    String(newId), user, JSON.stringify(items), String(total),
    address, payment, "new", new Date().toISOString()
  ]);
  res.status(201).json({ id: newId });
});

// Заказы пользователя
app.get("/api/orders/:login", async (req, res) => {
  const rows = await readSheet("Orders");
  const orders = rows.slice(1)
    .filter(r => r[1] === req.params.login)
    .map(r => ({
      id: Number(r[0]), userLogin: r[1], itemsJson: r[2],
      total: Number(r[3]), address: r[4], payment: r[5],
      status: r[6], createdAt: r[7]
    }));
  res.json(orders);
});

// Все заказы
app.get("/api/admin/orders", async (req, res) => {
  const rows = await readSheet("Orders");
  const orders = rows.slice(1).map(r => ({
    id: Number(r[0]), userLogin: r[1], itemsJson: r[2],
    total: Number(r[3]), address: r[4], payment: r[5],
    status: r[6], createdAt: r[7]
  }));
  res.json(orders);
});

// Сменить статус заказа
app.patch("/api/orders/:id/status", async (req, res) => {
  const { status } = req.body;
  const rows = await readSheet("Orders");
  const rowIndex = rows.findIndex(r => Number(r[0]) === Number(req.params.id));
  if (rowIndex === -1) return res.status(404).json({ error: "Заказ не найден" });
  const sheetRow = rowIndex + 1;
  await updateCell("Orders", `G${sheetRow}`, status);
  res.json({ ok: true });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, "0.0.0.0", () => {
  console.log(`Server running on port ${port}`);
});
