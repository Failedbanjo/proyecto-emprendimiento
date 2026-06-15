import { useState, useEffect } from 'react';
import './App.css';

const API_URL = "http://localhost:5000/api";
const WHATSAPP = "593995912272";

export default function App() {
  const [products, setProducts]         = useState([]);
  const [cart, setCart]                 = useState([]);
  const [activeTab, setActiveTab]       = useState('dashboard');
  const [searchQuery, setSearchQuery]   = useState('');
  const [selectedProduct, setSelected]  = useState(null);
  const [dbOrders, setDbOrders]         = useState([]);
  const [dbSupport, setDbSupport]       = useState([]);
  const [authToken, setAuthToken]       = useState(null);
  const [cartOpen, setCartOpen]         = useState(false);

  /* ── Cargar productos ── */
  useEffect(() => {
    fetch(`${API_URL}/products`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setProducts)
      .catch(() => {});
  }, []);

  /* ── Búsqueda + login oculto ── */
  const handleSearchKeyDown = async (e) => {
    if (e.key !== 'Enter') return;
    if (searchQuery !== 'TS2026Admin') return;
    try {
      const r = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: searchQuery })
      });
      if (!r.ok) return;
      const d = await r.json();
      if (!d.success) return;
      setAuthToken(d.token);
      fetchAdminData(d.token);
      setActiveTab('admin');
      setSearchQuery('');
      setSelected(null);
    } catch {}
  };

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  /* ── Carrito ── */
  const addToCart      = (p) => { setCart(c => [...c, p]); setCartOpen(true); };
  const removeFromCart = (i) => setCart(c => c.filter((_, idx) => idx !== i));
  const total          = cart.reduce((s, p) => s + p.price, 0);

  /* ── Checkout ── */
  const handleCheckout = async () => {
    if (!cart.length) return;
    const orderData = {
      productos: cart.map(p => `${p.name} ($${p.price.toFixed(2)})`).join(', '),
      total
    };
    try {
      await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });
      let msg = "Hola TechSinergia, confirmo el siguiente pedido:\n\n";
      cart.forEach(p => { msg += `- ${p.name} ($${p.price.toFixed(2)})\n`; });
      msg += `\n*Total a pagar: $${total.toFixed(2)}*`;
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank');
      setCart([]);
      setCartOpen(false);
    } catch { alert("Error del sistema: no se pudo registrar el pedido."); }
  };

  /* ── Soporte ── */
  const handleSupportSubmit = async (e) => {
    e.preventDefault();
    const data = {
      nombre:    e.target.nombre.value,
      correo:    e.target.correo.value,
      tipoEquipo: e.target.tipoEquipo.value,
      problema:  e.target.problema.value
    };
    try {
      await fetch(`${API_URL}/support`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const msg = `SOLICITUD DE SOPORTE\n\n*Cliente:* ${data.nombre}\n*Equipo:* ${data.tipoEquipo}\n*Problema:*\n"${data.problema}"`;
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank');
      e.target.reset();
    } catch { alert("Error al enviar la solicitud."); }
  };

  /* ── Admin: añadir producto ── */
  const handleAddProduct = async (e) => {
    e.preventDefault();
    const body = {
      name:      e.target.name.value,
      price:     parseFloat(e.target.price.value),
      condition: e.target.condition.value,
      specs:     e.target.specs.value,
      desc:      e.target.desc.value
    };
    const r = await fetch(`${API_URL}/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
      body: JSON.stringify(body)
    });
    if (r.ok) {
      e.target.reset();
      const pr = await fetch(`${API_URL}/products`);
      if (pr.ok) setProducts(await pr.json());
    } else { alert("Error al registrar el producto"); }
  };

  /* ── Admin: eliminar un producto ── */
  const handleDeleteProduct = async (id) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    try {
      const r = await fetch(`${API_URL}/admin/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (r.ok) setProducts(ps => ps.filter(p => p.id !== id));
      else alert('Error al eliminar en el servidor');
    } catch { alert('Error de conexión'); }
  };

  /* ── Admin: eliminar todos ── */
  const handleClearAll = async () => {
    try {
      const r = await fetch(`${API_URL}/admin/clear/products`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (r.ok) setProducts([]);
      else alert('Error al eliminar productos');
    } catch { alert('Error de conexión'); }
  };

  /* ── Admin: cargar datos ── */
  const fetchAdminData = async (token) => {
    try {
      const r = await fetch(`${API_URL}/admin/data`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (!r.ok) return;
      const d = await r.json();
      setDbOrders(d.orders);
      setDbSupport(d.support);
    } catch {}
  };

  const goTo = (tab) => { setActiveTab(tab); setSelected(null); };

  /* ════════════════════════════════════════════ RENDER ════════════════════════════════════════════ */
  return (
    <div className="app">

      {/* ── NAVBAR ── */}
      <nav className="navbar">
        <div className="nav-logo" onClick={() => goTo('dashboard')}>
          <img src="/nombreyslogan.png" alt="TechSinergia" />
        </div>

        {activeTab === 'catalog' && (
          <div className="nav-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input
              type="search"
              placeholder="Buscar componentes, hardware o equipos..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
          </div>
        )}

        <div className="nav-links">
          <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => goTo('dashboard')}>Inicio</button>
          <button className={activeTab === 'catalog'   ? 'active' : ''} onClick={() => goTo('catalog')}>Catálogo</button>
          <button className={activeTab === 'support'   ? 'active' : ''} onClick={() => goTo('support')}>Soporte</button>
          {activeTab === 'catalog' && (
            <button className="cart-btn" onClick={() => setCartOpen(o => !o)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
              {cart.length > 0 && <span className="cart-badge">{cart.length}</span>}
            </button>
          )}
        </div>
      </nav>

      <main className="main">

        {/* ══ DASHBOARD ══ */}
        {activeTab === 'dashboard' && (
          <div className="page dashboard-page">

            <section className="hero">
              <div className="hero-text">
                <div className="hero-tag">Soluciones Tecnológicas Integrales</div>
                <h1>Ingeniería<br/>al servicio<br/>de tu empresa</h1>
                <p>Soporte técnico especializado, desarrollo de software e infraestructura de hardware para la transformación digital de tu organización.</p>
                <div className="hero-actions">
                  <button className="btn-primary" onClick={() => goTo('catalog')}>Ver Catálogo</button>
                  <button className="btn-outline" onClick={() => goTo('support')}>Solicitar Soporte</button>
                </div>
              </div>
              <div className="hero-visual">
                <div className="hex-grid">
                  {['Soporte\nTécnico','Software','Hardware','Redes','ESD Lab','ISO 9001'].map((l,i) => (
                    <div key={i} className={`hex hex-${i}`}>
                      <span>{l}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="pillars">
              <div className="pillar">
                <div className="pillar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                </div>
                <h3>Misión</h3>
                <p>Proveer soluciones integrales en soporte técnico, desarrollo de software e infraestructura tecnológica, garantizando la continuidad operativa y transformación digital de nuestros clientes bajo estándares internacionales de calidad y seguridad.</p>
              </div>
              <div className="pillar">
                <div className="pillar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
                </div>
                <h3>Visión 2030</h3>
                <p>Consolidarnos como la empresa líder y referente de excelencia en servicios de ingeniería tecnológica en el mercado local, reconocidos por innovación continua, competencia técnica avanzada y estricto cumplimiento normativo internacional.</p>
              </div>
              <div className="pillar">
                <div className="pillar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                </div>
                <h3>Nuestros Servicios</h3>
                <ul>
                  <li>Venta de componentes y hardware especializado</li>
                  <li>Servicio técnico y diagnóstico microelectrónico</li>
                  <li>Desarrollo de software a medida</li>
                  <li>Laboratorio homologado bajo normativas ESD</li>
                </ul>
              </div>
            </section>

          </div>
        )}

        {/* ══ CATÁLOGO ══ */}
        {activeTab === 'catalog' && (
          <div className="page catalog-page">
            <div className="catalog-main">

              {selectedProduct ? (
                <div className="product-detail">
                  <button className="btn-back" onClick={() => setSelected(null)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
                    Volver al catálogo
                  </button>
                  <div className="detail-layout">
                    <div className="detail-img-box">
                      <img src={`https://via.placeholder.com/300x300/0d1b2a/1a73e8?text=${encodeURIComponent(selectedProduct.name)}`} alt={selectedProduct.name} />
                    </div>
                    <div className="detail-info">
                      <span className="badge">{selectedProduct.condition}</span>
                      <h2>{selectedProduct.name}</h2>
                      <div className="detail-price">${selectedProduct.price.toFixed(2)}</div>
                      <hr className="sep" />
                      {selectedProduct.desc && (
                        <div className="detail-block">
                          <h5>Descripción</h5>
                          <p>{selectedProduct.desc}</p>
                        </div>
                      )}
                      {selectedProduct.specs && (
                        <div className="detail-block">
                          <h5>Ficha Técnica</h5>
                          <p>{selectedProduct.specs}</p>
                        </div>
                      )}
                      <button className="btn-primary full" onClick={() => addToCart(selectedProduct)}>
                        Agregar al carrito
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="catalog-header">
                    <h2>{searchQuery ? `Resultados para "${searchQuery}"` : 'Inventario de Componentes'}</h2>
                    <span className="catalog-count">{filtered.length} producto{filtered.length !== 1 ? 's' : ''}</span>
                  </div>
                  {products.length === 0 ? (
                    <div className="empty-state">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
                      <p>Sin stock disponible. Intenta más tarde.</p>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="empty-state">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                      <p>No se encontraron resultados para tu búsqueda.</p>
                    </div>
                  ) : (
                    <div className="products-grid">
                      {filtered.map(p => (
                        <div key={p.id} className="product-card" onClick={() => setSelected(p)}>
                          <div className="card-img">
                            <img src={`https://via.placeholder.com/200x200/0d1b2a/1a73e8?text=${encodeURIComponent(p.name)}`} alt={p.name} />
                          </div>
                          <div className="card-body">
                            <span className="badge sm">{p.condition || 'Disponible'}</span>
                            <h4>{p.name}</h4>
                            <div className="card-footer">
                              <span className="card-price">${p.price.toFixed(2)}</span>
                              <span className="card-cta">Ver detalle →</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* ── CARRITO LATERAL ── */}
            <aside className={`cart-panel ${cartOpen ? 'open' : ''}`}>
              <div className="cart-header">
                <h3>Orden de Compra</h3>
                <button className="cart-close" onClick={() => setCartOpen(false)}>✕</button>
              </div>
              {cart.length === 0 ? (
                <p className="cart-empty">Tu carrito está vacío</p>
              ) : (
                <>
                  <div className="cart-items">
                    {cart.map((item, i) => (
                      <div key={i} className="cart-item">
                        <div className="cart-item-info">
                          <p className="cart-item-name">{item.name}</p>
                          <p className="cart-item-price">${item.price.toFixed(2)}</p>
                        </div>
                        <button className="btn-icon-remove" onClick={() => removeFromCart(i)}>✕</button>
                      </div>
                    ))}
                  </div>
                  <div className="cart-total-row">
                    <span>Total</span>
                    <strong>${total.toFixed(2)}</strong>
                  </div>
                  <button className="btn-primary full" onClick={handleCheckout}>
                    Confirmar por WhatsApp
                  </button>
                </>
              )}
            </aside>
          </div>
        )}

        {/* ══ SOPORTE ══ */}
        {activeTab === 'support' && (
          <div className="page support-page">
            <div className="support-card">
              <div className="support-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                <div>
                  <h2>Soporte Técnico Especializado</h2>
                  <p>Laboratorio homologado bajo normativas de aislamiento antiestático (ESD)</p>
                </div>
              </div>
              <form className="support-form" onSubmit={handleSupportSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Nombre Completo</label>
                    <input type="text" name="nombre" placeholder="Ej. Juan Pérez" required />
                  </div>
                  <div className="form-group">
                    <label>Correo Electrónico</label>
                    <input type="email" name="correo" placeholder="correo@empresa.com" required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Tipo de Equipo / Arquitectura</label>
                  <select name="tipoEquipo">
                    <option>Laptop / Portátil</option>
                    <option>Computadora de Escritorio</option>
                    <option>Otro</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Descripción del Fallo Técnico</label>
                  <textarea name="problema" rows="5" placeholder="Indica los síntomas, fallas o comportamientos del equipo..." required></textarea>
                </div>
                <button type="submit" className="btn-primary">Enviar Solicitud de Diagnóstico</button>
              </form>
            </div>
          </div>
        )}

        {/* ══ ADMIN ══ */}
        {activeTab === 'admin' && authToken && (
          <div className="page admin-page">
            <div className="admin-topbar">
              <h2>Consola de Administración</h2>
              <button className="btn-danger" onClick={() => { setAuthToken(null); goTo('dashboard'); }}>Cerrar sesión</button>
            </div>

            <div className="admin-section">
              <h4>Órdenes Recibidas <span className="count-badge">{dbOrders.length}</span></h4>
              {dbOrders.length === 0 ? <p className="no-data">Sin pedidos registrados.</p> : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Fecha</th><th>Productos</th><th>Total</th></tr></thead>
                    <tbody>{dbOrders.map(o => (
                      <tr key={o.id}><td>{o.fecha}</td><td>{o.productos}</td><td>${o.total.toFixed(2)}</td></tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="admin-section">
              <h4>Tickets de Soporte <span className="count-badge">{dbSupport.length}</span></h4>
              {dbSupport.length === 0 ? <p className="no-data">Sin solicitudes abiertas.</p> : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Fecha</th><th>Cliente</th><th>Equipo</th><th>Descripción</th></tr></thead>
                    <tbody>{dbSupport.map(s => (
                      <tr key={s.id}><td>{s.fecha}</td><td><strong>{s.nombre}</strong><br/><small>{s.correo}</small></td><td>{s.tipoEquipo}</td><td>{s.problema}</td></tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="admin-section">
              <div className="admin-section-head">
                <h4>Inventario <span className="count-badge">{products.length}</span></h4>
                {products.length > 0 && (
                  <button className="btn-danger sm" onClick={() => { if(window.confirm('¿Eliminar TODOS los productos?')) handleClearAll(); }}>
                    Eliminar todos
                  </button>
                )}
              </div>
              {products.length === 0 ? <p className="no-data">Sin productos en inventario.</p> : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>ID</th><th>Nombre</th><th>Precio</th><th>Condición</th><th></th></tr></thead>
                    <tbody>{products.map(p => (
                      <tr key={p.id}>
                        <td>#{p.id}</td>
                        <td>{p.name}</td>
                        <td>${p.price.toFixed(2)}</td>
                        <td>{p.condition}</td>
                        <td><button className="btn-danger sm" onClick={() => handleDeleteProduct(p.id)}>Eliminar</button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="admin-section">
              <h4>Añadir Producto</h4>
              <form className="admin-form" onSubmit={handleAddProduct}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Nombre del Producto</label>
                    <input type="text" name="name" placeholder="Ej. RAM DDR4 16GB" required />
                  </div>
                  <div className="form-group">
                    <label>Precio (USD)</label>
                    <input type="number" name="price" placeholder="0.00" step="0.01" required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Condición</label>
                  <select name="condition" required>
                    <option value="">Selecciona una opción</option>
                    <option value="Nuevo">Nuevo</option>
                    <option value="Reacondicionado">Reacondicionado</option>
                    <option value="Usado">Usado</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Ficha Técnica</label>
                  <textarea name="specs" rows="3" placeholder="Especificaciones técnicas del producto..." required></textarea>
                </div>
                <div className="form-group">
                  <label>Descripción</label>
                  <textarea name="desc" rows="3" placeholder="Descripción comercial del producto..." required></textarea>
                </div>
                <button type="submit" className="btn-primary">Registrar Producto</button>
              </form>
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <span>© 2026 TechSinergia Soluciones Integrales — Todos los derechos reservados</span>
      </footer>
    </div>
  );
}
