import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("inventory.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT,
    category TEXT,
    price REAL NOT NULL,
    stock INTEGER NOT NULL,
    size TEXT,
    color TEXT,
    image_url TEXT
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    total_price REAL NOT NULL,
    sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products (id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/products", (req, res) => {
    const products = db.prepare("SELECT * FROM products").all();
    res.json(products);
  });

  app.post("/api/products", (req, res) => {
    const { name, brand, category, price, stock, size, color, image_url } = req.body;
    const info = db.prepare(`
      INSERT INTO products (name, brand, category, price, stock, size, color, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, brand, category, price, stock, size, color, image_url);
    res.json({ id: info.lastInsertRowid });
  });

  app.put("/api/products/:id", (req, res) => {
    const { name, brand, category, price, stock, size, color, image_url } = req.body;
    db.prepare(`
      UPDATE products 
      SET name = ?, brand = ?, category = ?, price = ?, stock = ?, size = ?, color = ?, image_url = ?
      WHERE id = ?
    `).run(name, brand, category, price, stock, size, color, image_url, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/products/:id", (req, res) => {
    db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/sales", (req, res) => {
    const sales = db.prepare(`
      SELECT sales.*, products.name as product_name 
      FROM sales 
      JOIN products ON sales.product_id = products.id
      ORDER BY sale_date DESC
    `).all();
    res.json(sales);
  });

  app.post("/api/sales", (req, res) => {
    const { product_id, quantity, total_price } = req.body;
    
    const dbTransaction = db.transaction(() => {
      // Update stock
      const product = db.prepare("SELECT stock FROM products WHERE id = ?").get(product_id) as { stock: number };
      if (!product || product.stock < quantity) {
        throw new Error("Stock insuficiente");
      }
      
      db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?").run(quantity, product_id);
      
      // Record sale
      const info = db.prepare(`
        INSERT INTO sales (product_id, quantity, total_price)
        VALUES (?, ?, ?)
      `).run(product_id, quantity, total_price);
      
      return info.lastInsertRowid;
    });

    try {
      const saleId = dbTransaction();
      res.json({ id: saleId });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/stats", (req, res) => {
    const totalSales = db.prepare("SELECT SUM(total_price) as total FROM sales").get() as { total: number };
    const totalProducts = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
    const lowStock = db.prepare("SELECT COUNT(*) as count FROM products WHERE stock < 5").get() as { count: number };
    
    res.json({
      revenue: totalSales.total || 0,
      productCount: totalProducts.count || 0,
      lowStockCount: lowStock.count || 0
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
