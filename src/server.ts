import express from "express";
import cors from "cors";
import { ppg } from "./db.js";

const app = express();
app.use(cors());
app.use(express.json());

// Получить товары
app.get("/api/products", async (req, res) => {
  try {
    const rows = await ppg.sql`SELECT * FROM "Product" ORDER BY id ASC`.collect();
    res.json(rows);
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message ?? String(e) });
  }
});

// Добавить товар
app.post("/api/products", async (req, res) => {
  try {
    const { name, price, icon, category, description } = req.body;
    const rows = await ppg.sql`
      INSERT INTO "Product" (name, price, icon, category, description)
      VALUES (${name}, ${Number(price)}, ${icon || "🎁"}, ${category || "Разное"}, ${description || ""})
      RETURNING *
    `.collect();
    res.status(201).json(rows[0]);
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
    const rows = await ppg.sql`
      UPDATE "Product"
      SET name=${name}, price=${Number(price)}, icon=${icon || "🎁"}, category=${category || "Разное"}, description=${description || ""}
      WHERE id=${id}
      RETURNING *
    `.collect();
    res.json(rows[0]);
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message ?? String(e) });
  }
});

// Удалить товар
app.delete("/api/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await ppg.sql`DELETE FROM "Product" WHERE id=${id}`.collect();
    res.json({ ok: true });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message ?? String(e) });
  }
});

// Регистрация
app.post("/api/register", async (req, res) => {
  const { login, password } = req.body;
  try {
    const rows = await ppg.sql`
      INSERT INTO "User" (login, password, role)
      VALUES (${login}, ${password}, ${"user"})
      RETURNING id, login, role
    `.collect();
    res.status(201).json(rows[0]);
  } catch {
    res.status(400).json({ error: "Логин занят" });
  }
});

// Вход
app.post("/api/login", async (req, res) => {
  const { login, password } = req.body;
  const rows = await ppg.sql`
    SELECT id, login, role FROM "User" WHERE login=${login} AND password=${password}
  `.collect();
  if (rows[0]) res.json(rows[0]);
  else res.status(401).json({ error: "Неверный логин или пароль" });
});

// Все пользователи
app.get("/api/users", async (req, res) => {
  const rows = await ppg.sql`SELECT id, login, role FROM "User" ORDER BY id ASC`.collect();
  res.json(rows);
});

// Сменить роль
app.patch("/api/users/:login/role", async (req, res) => {
  const { role } = req.body;
  const rows = await ppg.sql`
    UPDATE "User" SET role=${role} WHERE login=${req.params.login}
    RETURNING id, login, role
  `.collect();
  res.json(rows[0]);
});

// Создать заказ
app.post("/api/orders", async (req, res) => {
  const { user, items, total, address, payment } = req.body;
  const rows = await ppg.sql`
    INSERT INTO "Order" ("userLogin", "itemsJson", total, address, payment, status)
    VALUES (${user}, ${JSON.stringify(items)}, ${total}, ${address}, ${payment}, ${"new"})
    RETURNING id
  `.collect();
  res.status(201).json(rows[0]);
});

// Заказы пользователя
app.get("/api/orders/:login", async (req, res) => {
  const rows = await ppg.sql`
    SELECT * FROM "Order" WHERE "userLogin"=${req.params.login} ORDER BY "createdAt" DESC
  `.collect();
  res.json(rows);
});

// Все заказы
app.get("/api/admin/orders", async (req, res) => {
  const rows = await ppg.sql`SELECT * FROM "Order" ORDER BY "createdAt" DESC`.collect();
  res.json(rows);
});

// Сменить статус заказа
app.patch("/api/orders/:id/status", async (req, res) => {
  const { status } = req.body;
  const rows = await ppg.sql`
    UPDATE "Order" SET status=${status} WHERE id=${Number(req.params.id)}
    RETURNING *
  `.collect();
  res.json(rows[0]);
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, "0.0.0.0", () => {
  console.log(`Server running on port ${port}`);
});