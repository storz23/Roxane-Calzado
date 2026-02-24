import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  TrendingUp, 
  Plus, 
  Search, 
  AlertTriangle,
  ChevronRight,
  X,
  Trash2,
  Edit2,
  CheckCircle2
} from 'lucide-react';
import { Product, Sale, Stats } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'inventory' | 'sales'>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [stats, setStats] = useState<Stats>({ revenue: 0, productCount: 0, lowStockCount: 0 });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productsRes, salesRes, statsRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/sales'),
        fetch('/api/stats')
      ]);
      setProducts(await productsRes.json());
      setSales(await salesRes.json());
      setStats(await statsRes.json());
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleAddSale = async (productId: number, quantity: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId,
          quantity,
          total_price: product.price * quantity
        })
      });
      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || "Error al registrar venta");
      }
    } catch (error) {
      console.error("Error adding sale:", error);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const productData = Object.fromEntries(formData.entries());
    
    const method = editingProduct ? 'PUT' : 'POST';
    const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...productData,
          price: parseFloat(productData.price as string),
          stock: parseInt(productData.stock as string)
        })
      });
      if (res.ok) {
        setIsModalOpen(false);
        setEditingProduct(null);
        fetchData();
      }
    } catch (error) {
      console.error("Error saving product:", error);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm("¿Estás seguro de eliminar este producto?")) return;
    try {
      await fetch(`/api/products/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (error) {
      console.error("Error deleting product:", error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row font-sans">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-zinc-200 p-6 flex flex-col">
        <div className="mb-10">
          <h1 className="font-serif text-2xl font-bold text-primary leading-tight">
            Roxane<br />
            <span className="text-sm font-sans font-normal text-zinc-500 uppercase tracking-widest italic">Moda y Calzado</span>
          </h1>
        </div>

        <nav className="space-y-2 flex-1">
          <NavItem 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')}
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
          />
          <NavItem 
            active={activeTab === 'inventory'} 
            onClick={() => setActiveTab('inventory')}
            icon={<Package size={20} />}
            label="Inventario"
          />
          <NavItem 
            active={activeTab === 'sales'} 
            onClick={() => setActiveTab('sales')}
            icon={<ShoppingCart size={20} />}
            label="Ventas"
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-zinc-100">
          <div className="flex items-center gap-3 p-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-neon text-xs font-bold">R</div>
            <div>
              <p className="text-sm font-medium">Admin Roxane</p>
              <p className="text-xs text-zinc-500">Administrador</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900">
              {activeTab === 'dashboard' && 'Resumen General'}
              {activeTab === 'inventory' && 'Gestión de Inventario'}
              {activeTab === 'sales' && 'Historial de Ventas'}
            </h2>
            <p className="text-zinc-500 text-sm">
              {new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          
          {activeTab === 'inventory' && (
            <button 
              onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}
              className="bg-primary text-neon px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 transition-opacity shadow-sm font-bold"
            >
              <Plus size={18} />
              Nuevo Producto
            </button>
          )}
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard 
                  label="Ventas Totales" 
                  value={`$${stats.revenue.toLocaleString()}`} 
                  icon={<TrendingUp />}
                  trend="+12% vs mes anterior"
                />
                <StatCard 
                  label="Productos" 
                  value={stats.productCount.toString()} 
                  icon={<Package />}
                />
                <StatCard 
                  label="Stock Bajo" 
                  value={stats.lowStockCount.toString()} 
                  icon={<AlertTriangle />}
                  alert={stats.lowStockCount > 0}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Recent Sales */}
                <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm">
                  <h3 className="text-lg font-bold mb-4 flex items-center justify-between">
                    Ventas Recientes
                    <button onClick={() => setActiveTab('sales')} className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
                      Ver todo <ChevronRight size={14} />
                    </button>
                  </h3>
                  <div className="space-y-4">
                    {sales.slice(0, 5).map(sale => (
                      <div key={sale.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-zinc-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center">
                            <ShoppingCart size={18} className="text-zinc-500" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{sale.product_name}</p>
                            <p className="text-xs text-zinc-500">{new Date(sale.sale_date).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-primary">+${sale.total_price.toLocaleString()}</p>
                          <p className="text-xs text-zinc-500">{sale.quantity} unidad(es)</p>
                        </div>
                      </div>
                    ))}
                    {sales.length === 0 && <p className="text-center py-10 text-zinc-400 text-sm">No hay ventas registradas aún.</p>}
                  </div>
                </div>

                {/* Low Stock Alert */}
                <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm">
                  <h3 className="text-lg font-bold mb-4">Alertas de Inventario</h3>
                  <div className="space-y-4">
                    {products.filter(p => p.stock < 5).slice(0, 5).map(product => (
                      <div key={product.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                            <AlertTriangle size={18} className="text-amber-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-amber-900">{product.name}</p>
                            <p className="text-xs text-amber-700">{product.brand} - Talla {product.size}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-amber-700">{product.stock} en stock</p>
                          <button 
                            onClick={() => { setEditingProduct(product); setIsModalOpen(true); }}
                            className="text-xs underline text-amber-800"
                          >
                            Reponer
                          </button>
                        </div>
                      </div>
                    ))}
                    {products.filter(p => p.stock < 5).length === 0 && (
                      <div className="text-center py-10">
                        <CheckCircle2 size={32} className="mx-auto text-emerald-500 mb-2" />
                        <p className="text-zinc-500 text-sm">Todo el inventario está al día.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'inventory' && (
            <motion.div 
              key="inventory"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
                <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input 
                      type="text" 
                      placeholder="Buscar por nombre, marca o categoría..." 
                      className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 transition-all text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select className="text-sm border border-zinc-200 rounded-lg px-3 py-2 bg-white">
                      <option>Todas las categorías</option>
                      <option>Zapatos</option>
                      <option>Tenis</option>
                      <option>Botas</option>
                      <option>Sandalias</option>
                    </select>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-zinc-50/50 text-zinc-500 text-xs uppercase tracking-wider">
                        <th className="px-6 py-4 font-semibold">Producto</th>
                        <th className="px-6 py-4 font-semibold">Categoría</th>
                        <th className="px-6 py-4 font-semibold">Precio</th>
                        <th className="px-6 py-4 font-semibold">Stock</th>
                        <th className="px-6 py-4 font-semibold">Talla/Color</th>
                        <th className="px-6 py-4 font-semibold text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {products.map(product => (
                        <tr key={product.id} className="hover:bg-zinc-50/50 transition-colors group">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              {product.image_url ? (
                                <img src={product.image_url} alt={product.name} className="w-10 h-10 rounded-lg object-cover border border-zinc-100" />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-400">
                                  <Package size={20} />
                                </div>
                              )}
                              <div>
                                <p className="text-sm font-bold text-zinc-900">{product.name}</p>
                                <p className="text-xs text-zinc-500">{product.brand}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-zinc-600">{product.category}</td>
                          <td className="px-6 py-4 text-sm font-semibold text-zinc-900">${product.price.toLocaleString()}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                              product.stock < 5 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                            }`}>
                              {product.stock} unidades
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-zinc-500">
                            {product.size} / {product.color}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={() => handleAddSale(product.id, 1)}
                                className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                title="Vender 1 unidad"
                              >
                                <ShoppingCart size={16} />
                              </button>
                              <button 
                                onClick={() => { setEditingProduct(product); setIsModalOpen(true); }}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button 
                                onClick={() => handleDeleteProduct(product.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {products.length === 0 && (
                    <div className="text-center py-20">
                      <Package size={48} className="mx-auto text-zinc-200 mb-4" />
                      <p className="text-zinc-500">No hay productos en el inventario.</p>
                      <button 
                        onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}
                        className="mt-4 text-sm text-zinc-900 font-bold underline"
                      >
                        Agregar mi primer producto
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'sales' && (
            <motion.div 
              key="sales"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-zinc-50/50 text-zinc-500 text-xs uppercase tracking-wider">
                        <th className="px-6 py-4 font-semibold">Fecha</th>
                        <th className="px-6 py-4 font-semibold">Producto</th>
                        <th className="px-6 py-4 font-semibold">Cantidad</th>
                        <th className="px-6 py-4 font-semibold">Total</th>
                        <th className="px-6 py-4 font-semibold text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {sales.map(sale => (
                        <tr key={sale.id} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="px-6 py-4 text-sm text-zinc-500">
                            {new Date(sale.sale_date).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-zinc-900">{sale.product_name}</td>
                          <td className="px-6 py-4 text-sm text-zinc-600">{sale.quantity}</td>
                          <td className="px-6 py-4 text-sm font-bold text-primary">${sale.total_price.toLocaleString()}</td>
                          <td className="px-6 py-4 text-right">
                            <span className="px-2 py-1 bg-neon text-primary rounded-full text-[10px] font-bold uppercase">
                              Completada
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {sales.length === 0 && (
                    <div className="text-center py-20">
                      <ShoppingCart size={48} className="mx-auto text-zinc-200 mb-4" />
                      <p className="text-zinc-500">No se han registrado ventas.</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Product Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-zinc-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
                <h3 className="text-xl font-bold">{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Nombre del Producto</label>
                    <input name="name" defaultValue={editingProduct?.name} required className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-zinc-900/10 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Marca</label>
                    <input name="brand" defaultValue={editingProduct?.brand} className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-zinc-900/10 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Categoría</label>
                    <select name="category" defaultValue={editingProduct?.category} className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-zinc-900/10 outline-none bg-white">
                      <option value="Zapatos">Zapatos</option>
                      <option value="Tenis">Tenis</option>
                      <option value="Botas">Botas</option>
                      <option value="Sandalias">Sandalias</option>
                      <option value="Accesorios">Accesorios</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Precio ($)</label>
                    <input name="price" type="number" step="0.01" defaultValue={editingProduct?.price} required className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-zinc-900/10 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Stock Inicial</label>
                    <input name="stock" type="number" defaultValue={editingProduct?.stock} required className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-zinc-900/10 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Talla</label>
                    <input name="size" defaultValue={editingProduct?.size} className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-zinc-900/10 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Color</label>
                    <input name="color" defaultValue={editingProduct?.color} className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-zinc-900/10 outline-none" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">URL de Imagen (opcional)</label>
                    <input name="image_url" defaultValue={editingProduct?.image_url} placeholder="https://..." className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-zinc-900/10 outline-none" />
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors font-medium">Cancelar</button>
                  <button type="submit" className="flex-1 px-4 py-2 bg-primary text-neon rounded-lg hover:opacity-90 transition-opacity font-bold">Guardar Producto</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
        active 
          ? 'bg-primary text-neon shadow-lg shadow-primary/20' 
          : 'text-zinc-500 hover:bg-primary/10 hover:text-primary'
      }`}
    >
      {icon}
      <span className="font-medium text-sm">{label}</span>
    </button>
  );
}

function StatCard({ label, value, icon, trend, alert }: { label: string, value: string, icon: React.ReactNode, trend?: string, alert?: boolean }) {
  return (
    <div className={`bg-white p-6 rounded-2xl border ${alert ? 'border-amber-200 bg-amber-50/30' : 'border-zinc-200'} shadow-sm`}>
      <div className="flex justify-between items-start mb-4">
        <div className={`p-2 rounded-xl ${alert ? 'bg-amber-100' : 'bg-primary/10'}`}>
          {React.cloneElement(icon as React.ReactElement, { className: alert ? 'text-amber-600' : 'text-primary' })}
        </div>
        {trend && <span className="text-[10px] font-bold text-primary bg-neon px-2 py-1 rounded-full">{trend}</span>}
      </div>
      <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1">{label}</p>
      <h4 className="text-2xl font-bold text-zinc-900">{value}</h4>
    </div>
  );
}
