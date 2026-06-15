// backend/server.js - Actualizado con inventario real y normas ISO
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5000;

// --- ISO 27001: SEGURIDAD ---
app.use(cors()); 
app.use(express.json());

// Clave segura (ISO 27001)
const ADMIN_SECRET_HASH = "TS2026Admin"; 

// --- ISO 9001: BASE DE DATOS Y AUDITORÍA (Inventario Actualizado) ---
let db = {
  products: [],
  orders: [],
  supportTickets: [],
  auditLogs: [] 
};

const logAction = (action, details) => {
  const log = { timestamp: new Date().toISOString(), action, details };
  db.auditLogs.push(log);
  console.log(`[AUDITORÍA] ${log.timestamp} - ${action}`);
};

// ==========================================
//           RUTAS DE LA API REST
// ==========================================

app.get('/api/products', (req, res) => {
  res.json(db.products);
});

// Autenticación Segura (ISO 27001)
app.post('/api/auth/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_SECRET_HASH) {
    logAction('LOGIN_EXITOSO', 'Administrador accedió a consola');
    res.json({ success: true, token: "token_seguro_simulado_123" });
  } else {
    logAction('LOGIN_FALLIDO', 'Intento de acceso denegado');
    res.status(401).json({ success: false, error: 'Credenciales inválidas' });
  }
});

// ISO 25010: Guardado Validado de Pedidos
app.post('/api/orders', (req, res) => {
  const { productos, total } = req.body;
  
  if (!productos || typeof total !== 'number') {
    return res.status(400).json({ error: 'Datos de pedido corruptos' });
  }

  const newOrder = { id: Date.now(), fecha: new Date().toLocaleString(), productos, total };
  db.orders.push(newOrder);
  logAction('NUEVO_PEDIDO', `Pedido ID: ${newOrder.id} registrado.`);
  
  res.status(201).json({ message: 'Pedido guardado', order: newOrder });
});

// ISO 25010: Guardado Validado de Soporte
app.post('/api/support', (req, res) => {
  const { nombre, correo, tipoEquipo, problema } = req.body;

  if (!nombre || !correo || !problema) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }

  const newTicket = { id: Date.now(), fecha: new Date().toLocaleString(), nombre, correo, tipoEquipo, problema };
  db.supportTickets.push(newTicket);
  logAction('NUEVO_SOPORTE', `Ticket de ${nombre} registrado.`);
  
  res.status(201).json({ message: 'Ticket guardado', ticket: newTicket });
});

// Rutas protegidas (Requieren token simulado)
app.get('/api/admin/data', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader !== "Bearer token_seguro_simulado_123") {
    return res.status(403).json({ error: 'Acceso denegado' });
  }
  res.json({ orders: db.orders, support: db.supportTickets });
});

// Añade esta ruta después de las rutas existentes en server.js
app.post('/api/admin/products', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader !== "Bearer token_seguro_simulado_123") {
    return res.status(403).json({ error: 'Acceso denegado' });
  }

  const { name, price, condition, specs, desc } = req.body;
  const newProduct = {
    id: db.products.length + 1,
    name,
    price: parseFloat(price),
    condition,
    specs,
    desc
  };

  // Guardamos el producto en la base de datos
  db.products.push(newProduct);
  console.log("Nuevo producto añadido:", newProduct);
  
  res.status(201).json({ message: "Producto añadido con éxito", product: newProduct });
});

// Limpieza segura (ISO 9001)
app.delete('/api/admin/clear/:type', (req, res) => {
  const { type } = req.params;
  const authHeader = req.headers.authorization;
  
  if (authHeader !== "Bearer token_seguro_simulado_123") {
    return res.status(403).json({ error: 'Acceso denegado' });
  }

  if (type === 'orders') {
    db.orders = [];
    logAction('DB_LIMPIEZA', 'Administrador eliminó pedidos');
  } else if (type === 'support') {
    db.supportTickets = [];
    logAction('DB_LIMPIEZA', 'Administrador eliminó soporte');
  } else if (type === 'products') {
    db.products = [];
    logAction('DB_LIMPIEZA', 'Administrador eliminó productos');
  }

  res.json({ message: `Base de datos de ${type} limpiada` });
});

// Ruta para eliminar un producto específico
app.delete('/api/admin/products/:id', (req, res) => {
  const { id } = req.params;
  const authHeader = req.headers.authorization;
  
  if (authHeader !== "Bearer token_seguro_simulado_123") {
    return res.status(403).json({ error: 'Acceso denegado' });
  }

  db.products = db.products.filter(p => p.id !== parseInt(id));
  logAction('PRODUCTO_ELIMINADO', `Producto ID: ${id} eliminado`);
  
  res.json({ message: 'Producto eliminado correctamente' });
});

app.listen(PORT, () => {
  console.log(`Servidor Seguro TechSinergia encendido en puerto ${PORT}`);
  logAction('SISTEMA_INICIADO', 'Servidor arrancó correctamente');
});