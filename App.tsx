
import React, { useState, useEffect, useMemo } from 'react';
import { Storage } from './services/storage';
import { User, Product, Sale, CaisseSession, Page, Role } from './types';
import { Card, Button, Input, Select, Modal, Badge } from './components/UI';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { getBusinessInsights } from './services/geminiService';

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>('vente');
  
  // Data State
  const [users, setUsers] = useState<User[]>([]);
  const [stock, setStock] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [openings, setOpenings] = useState<CaisseSession[]>([]);
  
  // UI States
  const [showProductModal, setShowProductModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showOpenCaisseModal, setShowOpenCaisseModal] = useState(false);
  const [showCloseCaisseModal, setShowCloseCaisseModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [insights, setInsights] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Form States
  const [loginForm, setLoginForm] = useState({ user: '', pass: '', role: 'admin' as Role });
  const [saleForm, setSaleForm] = useState({ productName: '', qty: 1 });

  useEffect(() => {
    const saved = Storage.getCurrentUser();
    if (saved) {
      const allUsers = Storage.getUsers();
      const user = allUsers.find(u => u.user === saved.user);
      if (user) {
        setCurrentUser(user);
        setIsLoggedIn(true);
      }
    }
    setUsers(Storage.getUsers());
    setStock(Storage.getStock());
    setSales(Storage.getSales());
    setOpenings(Storage.getOpenings());
  }, []);

  const saveAll = () => {
    Storage.setUsers(users);
    Storage.setStock(stock);
    Storage.setSales(sales);
    Storage.setOpenings(openings);
  };

  useEffect(() => {
    if (isLoggedIn) saveAll();
  }, [users, stock, sales, openings]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const found = users.find(u => u.user === loginForm.user && u.pass === loginForm.pass && u.role === loginForm.role);
    if (found) {
      setCurrentUser(found);
      setIsLoggedIn(true);
      Storage.setCurrentUser({ user: found.user, role: found.role });
    } else {
      alert("Identifiants incorrects !");
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    Storage.setCurrentUser(null);
  };

  const getCaisseToday = () => {
    if (!currentUser) return null;
    const today = new Date().toLocaleDateString('fr-FR');
    return openings.find(o => o.user === currentUser.user && o.date === today);
  };

  const currentCaisse = getCaisseToday();

  const handleOpenCaisse = () => {
    const today = new Date().toLocaleDateString('fr-FR');
    const newSession: CaisseSession = {
      user: currentUser!.user,
      date: today,
      openTime: new Date().toLocaleTimeString('fr-FR'),
      closed: false,
      closeTime: null,
      total: 0
    };
    setOpenings([...openings, newSession]);
    setShowOpenCaisseModal(false);
  };

  const handleCloseCaisse = () => {
    if (!currentCaisse) return;
    const today = new Date().toLocaleDateString('fr-FR');
    const daySales = sales.filter(s => s.date.includes(today));
    const total = daySales.reduce((acc, s) => acc + (s.qty * s.price), 0);
    
    setOpenings(openings.map(o => 
      (o.user === currentUser!.user && o.date === today) 
      ? { ...o, closed: true, closeTime: new Date().toLocaleTimeString('fr-FR'), total } 
      : o
    ));
    setShowCloseCaisseModal(false);
  };

  const handleAddSale = () => {
    if (!currentCaisse || currentCaisse.closed) {
      alert("La caisse doit être ouverte !");
      return;
    }
    const product = stock.find(p => p.name === saleForm.productName);
    if (!product || product.qty < saleForm.qty) {
      alert("Stock insuffisant !");
      return;
    }

    const newSale: Sale = {
      id: `s-${Date.now()}`,
      product: product.name,
      model: product.model,
      quality: product.quality,
      qty: saleForm.qty,
      price: product.price,
      date: new Date().toLocaleString()
    };

    setStock(stock.map(p => p.id === product.id ? { ...p, qty: p.qty - saleForm.qty } : p));
    setSales([...sales, newSale]);
    setSaleForm({ productName: '', qty: 1 });
  };

  const generateInsights = async () => {
    setIsAnalyzing(true);
    const result = await getBusinessInsights(sales.slice(-20));
    setInsights(result);
    setIsAnalyzing(false);
  };

  const salesData = useMemo(() => {
    const map: Record<string, number> = {};
    sales.slice(-10).forEach(s => {
      const label = s.date.split(' ')[0];
      map[label] = (map[label] || 0) + (s.qty * s.price);
    });
    return Object.entries(map).map(([name, total]) => ({ name, total }));
  }, [sales]);

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-indigo-900 via-slate-900 to-black">
        <Card className="w-full max-w-md animate-in slide-in-from-bottom duration-500 shadow-2xl bg-white/95 backdrop-blur">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg shadow-indigo-500/50">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Jason ERP Pro</h1>
            <p className="text-slate-500 font-medium">Connectez-vous à votre espace</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Utilisateur</label>
              <Input placeholder="Votre identifiant" value={loginForm.user} onChange={e => setLoginForm({ ...loginForm, user: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Mot de passe</label>
              <Input type="password" placeholder="••••••••" value={loginForm.pass} onChange={e => setLoginForm({ ...loginForm, pass: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Rôle</label>
              <Select value={loginForm.role} onChange={e => setLoginForm({ ...loginForm, role: e.target.value as Role })}>
                <option value="admin">Administrateur</option>
                <option value="user">Vendeur / Utilisateur</option>
              </Select>
            </div>
            <Button type="submit" className="w-full py-3 mt-4 text-lg">Entrer dans l'ERP</Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-slate-900 text-slate-300 flex-shrink-0 flex flex-col border-r border-slate-800">
        <div className="p-8 flex items-center gap-4 bg-slate-950/40">
          <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">Jason ERP</h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <button 
            onClick={() => setCurrentPage('vente')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentPage === 'vente' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'hover:bg-slate-800 text-slate-400'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
            <span className="font-semibold">Ventes & Caisse</span>
          </button>
          
          <button 
            onClick={() => setCurrentPage('stock')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentPage === 'stock' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'hover:bg-slate-800 text-slate-400'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>
            <span className="font-semibold">Inventaire Stock</span>
          </button>

          {currentUser?.role === 'admin' && (
            <>
              <button 
                onClick={() => setCurrentPage('stats')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentPage === 'stats' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
                <span className="font-semibold">Statistiques</span>
              </button>
              
              <button 
                onClick={() => setCurrentPage('users')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentPage === 'users' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'hover:bg-slate-800 text-slate-400'}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 15.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                <span className="font-semibold">Équipe & Accès</span>
              </button>
            </>
          )}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950/20">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-white">
              {currentUser?.user.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{currentUser?.user}</p>
              <p className="text-xs text-slate-500 uppercase">{currentUser?.role}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-all font-medium"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-slate-50 relative">
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-slate-200 px-8 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-extrabold text-slate-800 capitalize tracking-tight">{currentPage}</h2>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
              <p className="text-sm font-semibold text-slate-600">{new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto space-y-8">
          
          {/* Caisse Control */}
          <section className="animate-in fade-in slide-in-from-top duration-500">
            {!currentCaisse || currentCaisse.closed ? (
              <Card className="bg-indigo-50 border-indigo-100 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">Caisse Fermée</h3>
                    <p className="text-slate-500 text-sm">Vous devez ouvrir une session pour encaisser des ventes.</p>
                  </div>
                </div>
                <Button onClick={() => setShowOpenCaisseModal(true)} variant="primary" className="px-8 py-3 shadow-lg shadow-indigo-600/30">Ouvrir la Caisse</Button>
              </Card>
            ) : (
              <Card className="bg-emerald-50 border-emerald-100 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 11V7a4 4 0 118 0v4m0 4v2m0-6V4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">Caisse Ouverte</h3>
                    <p className="text-slate-500 text-sm">Session active par {currentCaisse.user} depuis {currentCaisse.openTime}.</p>
                  </div>
                </div>
                <Button onClick={() => setShowCloseCaisseModal(true)} variant="danger" className="px-8 py-3 shadow-lg shadow-rose-600/30">Clôturer la Caisse</Button>
              </Card>
            )}
          </section>

          {/* Conditional Views */}
          {currentPage === 'vente' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* POS Interface */}
              <Card className="lg:col-span-1 h-fit">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <span className="w-2 h-6 bg-indigo-600 rounded-full"></span>
                  Nouvelle Transaction
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Produit</label>
                    <Select value={saleForm.productName} onChange={e => setSaleForm({ ...saleForm, productName: e.target.value })}>
                      <option value="">-- Choisir un produit --</option>
                      {stock.filter(p => p.qty > 0).map(p => (
                        <option key={p.id} value={p.name}>{p.name} ({p.model}) - {p.price.toLocaleString()}F</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Quantité</label>
                    <Input type="number" min="1" value={saleForm.qty} onChange={e => setSaleForm({ ...saleForm, qty: parseInt(e.target.value) || 0 })} />
                  </div>
                  <Button className="w-full py-4 text-lg font-bold" onClick={handleAddSale} disabled={!currentCaisse || currentCaisse.closed}>
                    Valider la Vente
                  </Button>
                </div>
              </Card>

              {/* History */}
              <Card className="lg:col-span-2 overflow-hidden flex flex-col">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <span className="w-2 h-6 bg-indigo-600 rounded-full"></span>
                  Dernières Ventes
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 border-y border-slate-100 text-xs uppercase text-slate-500 font-bold tracking-wider">
                      <tr>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Produit</th>
                        <th className="px-6 py-4">Quantité</th>
                        <th className="px-6 py-4">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sales.slice(-10).reverse().map(s => (
                        <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 text-sm text-slate-600">{s.date.split(',')[1] || s.date}</td>
                          <td className="px-6 py-4 font-semibold text-slate-800">{s.product} <span className="text-xs text-slate-400">({s.model})</span></td>
                          <td className="px-6 py-4 text-sm font-bold">{s.qty}</td>
                          <td className="px-6 py-4 text-sm font-extrabold text-emerald-600">{(s.qty * s.price).toLocaleString()} F</td>
                        </tr>
                      ))}
                      {sales.length === 0 && (
                        <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-medium">Aucune vente enregistrée.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {currentPage === 'stock' && (
            <Card>
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <span className="w-2 h-6 bg-indigo-600 rounded-full"></span>
                  Gestion de l'Inventaire
                </h3>
                {currentUser?.role === 'admin' && (
                  <Button onClick={() => { setEditingProduct(null); setShowProductModal(true); }} variant="success">
                    Ajouter un Produit
                  </Button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-y border-slate-100 text-xs uppercase text-slate-500 font-bold tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Nom / Modèle</th>
                      <th className="px-6 py-4 text-center">Qualité</th>
                      <th className="px-6 py-4 text-center">Quantité</th>
                      <th className="px-6 py-4 text-center">Prix</th>
                      <th className="px-6 py-4 text-center">Statut</th>
                      {currentUser?.role === 'admin' && <th className="px-6 py-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stock.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-bold text-slate-800">{p.name}</p>
                          <p className="text-xs text-slate-400 uppercase tracking-tighter">{p.model}</p>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <Badge variant={p.quality === 'Premium' ? 'success' : 'info'}>{p.quality}</Badge>
                        </td>
                        <td className="px-6 py-4 text-center font-bold">{p.qty}</td>
                        <td className="px-6 py-4 text-center font-extrabold text-indigo-600">{p.price.toLocaleString()} F</td>
                        <td className="px-6 py-4 text-center">
                          {p.qty <= 0 ? <Badge variant="danger">Rupture</Badge> : 
                           p.qty <= 5 ? <Badge variant="warning">Bas</Badge> : 
                           <Badge variant="success">Ok</Badge>}
                        </td>
                        {currentUser?.role === 'admin' && (
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button onClick={() => { setEditingProduct(p); setShowProductModal(true); }} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg></button>
                              <button onClick={() => setStock(stock.filter(item => item.id !== p.id))} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {currentPage === 'stats' && (
            <div className="space-y-8 animate-in fade-in duration-700">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-l-4 border-l-indigo-600">
                  <h4 className="text-slate-500 text-sm font-bold uppercase mb-2">Chiffre d'Affaire</h4>
                  <p className="text-3xl font-extrabold text-slate-800">{sales.reduce((a, b) => a + (b.qty * b.price), 0).toLocaleString()} <span className="text-lg text-slate-400">FCFA</span></p>
                </Card>
                <Card className="border-l-4 border-l-emerald-500">
                  <h4 className="text-slate-500 text-sm font-bold uppercase mb-2">Ventes Totales</h4>
                  <p className="text-3xl font-extrabold text-slate-800">{sales.length} <span className="text-lg text-slate-400">Unités</span></p>
                </Card>
                <Card className="border-l-4 border-l-amber-500">
                  <h4 className="text-slate-500 text-sm font-bold uppercase mb-2">Stock Valeur</h4>
                  <p className="text-3xl font-extrabold text-slate-800">{stock.reduce((a, b) => a + (b.qty * b.price), 0).toLocaleString()} <span className="text-lg text-slate-400">FCFA</span></p>
                </Card>
              </div>

              {/* Chart */}
              <Card className="h-[400px]">
                <h3 className="text-xl font-bold mb-8">Évolution des Ventes</h3>
                <ResponsiveContainer width="100%" height="80%">
                  <LineChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                    <Line type="monotone" dataKey="total" stroke="#4f46e5" strokeWidth={4} dot={{ r: 6, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>

              {/* AI Insights */}
              <Card className="bg-gradient-to-br from-indigo-600 to-indigo-800 text-white relative overflow-hidden">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-bold flex items-center gap-3">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd"></path></svg>
                      Analyse AI des Ventes
                    </h3>
                    <Button variant="secondary" onClick={generateInsights} disabled={isAnalyzing}>
                      {isAnalyzing ? 'Analyse...' : 'Générer Insights'}
                    </Button>
                  </div>
                  <div className="bg-white/10 rounded-xl p-6 min-h-[100px] border border-white/20">
                    {insights ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{insights}</p>
                    ) : (
                      <p className="text-indigo-100 italic opacity-70 text-center">Cliquez sur le bouton pour analyser vos performances de vente avec l'intelligence artificielle.</p>
                    )}
                  </div>
                </div>
                {/* Decoration blobs */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-400/10 rounded-full -ml-32 -mb-32 blur-3xl"></div>
              </Card>
            </div>
          )}

          {currentPage === 'users' && (
            <Card>
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <span className="w-2 h-6 bg-indigo-600 rounded-full"></span>
                  Utilisateurs du Système
                </h3>
                <Button onClick={() => { setEditingUser(null); setShowUserModal(true); }} variant="primary">
                  Nouvel Utilisateur
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-y border-slate-100 text-xs uppercase text-slate-500 font-bold tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Nom d'Utilisateur</th>
                      <th className="px-6 py-4">Rôle</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-800">{u.user}</td>
                        <td className="px-6 py-4">
                          <Badge variant={u.role === 'admin' ? 'success' : 'info'}>{u.role}</Badge>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => { setEditingUser(u); setShowUserModal(true); }} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg></button>
                            <button onClick={() => setUsers(users.filter(item => item.id !== u.id))} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

        </div>
      </main>

      {/* Modals */}
      <Modal 
        isOpen={showProductModal} 
        onClose={() => setShowProductModal(false)} 
        title={editingProduct ? "Modifier le Produit" : "Nouveau Produit"}
      >
        <div className="space-y-4">
          <div><label className="text-sm font-bold text-slate-700">Nom du produit</label><Input id="p-name" defaultValue={editingProduct?.name} /></div>
          <div><label className="text-sm font-bold text-slate-700">Modèle</label><Input id="p-model" defaultValue={editingProduct?.model} /></div>
          <div><label className="text-sm font-bold text-slate-700">Qualité</label>
            <Select id="p-quality" defaultValue={editingProduct?.quality}>
              <option value="Standard">Standard</option>
              <option value="Premium">Premium</option>
              <option value="Luxe">Luxe</option>
            </Select>
          </div>
          <div><label className="text-sm font-bold text-slate-700">Prix (FCFA)</label><Input id="p-price" type="number" defaultValue={editingProduct?.price} /></div>
          <div><label className="text-sm font-bold text-slate-700">Quantité en stock</label><Input id="p-qty" type="number" defaultValue={editingProduct?.qty} /></div>
          <Button className="w-full mt-4" onClick={() => {
            const name = (document.getElementById('p-name') as HTMLInputElement).value;
            const model = (document.getElementById('p-model') as HTMLInputElement).value;
            const quality = (document.getElementById('p-quality') as HTMLSelectElement).value;
            const price = parseFloat((document.getElementById('p-price') as HTMLInputElement).value);
            const qty = parseInt((document.getElementById('p-qty') as HTMLInputElement).value);
            
            if (editingProduct) {
              setStock(stock.map(p => p.id === editingProduct.id ? { ...p, name, model, quality, price, qty } : p));
            } else {
              setStock([...stock, { id: `p-${Date.now()}`, name, model, quality, price, qty }]);
            }
            setShowProductModal(false);
          }}>Enregistrer</Button>
        </div>
      </Modal>

      <Modal isOpen={showOpenCaisseModal} onClose={() => setShowOpenCaisseModal(false)} title="Ouverture de Session">
        <p className="mb-6 text-slate-600">Confirmez-vous l'ouverture de la caisse pour la journée du <span className="font-bold">{new Date().toLocaleDateString('fr-FR')}</span> ?</p>
        <div className="flex gap-4">
          <Button variant="secondary" className="flex-1" onClick={() => setShowOpenCaisseModal(false)}>Annuler</Button>
          <Button variant="primary" className="flex-1" onClick={handleOpenCaisse}>Confirmer l'Ouverture</Button>
        </div>
      </Modal>

      <Modal isOpen={showCloseCaisseModal} onClose={() => setShowCloseCaisseModal(false)} title="Clôture de Session">
        <p className="mb-6 text-slate-600">Attention, vous êtes sur le point de clôturer la caisse. Cette action est irréversible pour aujourd'hui.</p>
        <div className="flex gap-4">
          <Button variant="secondary" className="flex-1" onClick={() => setShowCloseCaisseModal(false)}>Retour</Button>
          <Button variant="danger" className="flex-1" onClick={handleCloseCaisse}>Confirmer la Fermeture</Button>
        </div>
      </Modal>

      <Modal 
        isOpen={showUserModal} 
        onClose={() => setShowUserModal(false)} 
        title={editingUser ? "Modifier Utilisateur" : "Nouvel Utilisateur"}
      >
        <div className="space-y-4">
          <div><label className="text-sm font-bold text-slate-700">Nom d'utilisateur</label><Input id="u-name" defaultValue={editingUser?.user} /></div>
          <div><label className="text-sm font-bold text-slate-700">Mot de passe</label><Input id="u-pass" type="password" placeholder="Laissez vide pour conserver" /></div>
          <div><label className="text-sm font-bold text-slate-700">Rôle</label>
            <Select id="u-role" defaultValue={editingUser?.role}>
              <option value="user">Utilisateur / Vendeur</option>
              <option value="admin">Administrateur</option>
            </Select>
          </div>
          <Button className="w-full mt-4" onClick={() => {
            const user = (document.getElementById('u-name') as HTMLInputElement).value;
            const pass = (document.getElementById('u-pass') as HTMLInputElement).value;
            const role = (document.getElementById('u-role') as HTMLSelectElement).value as Role;
            
            if (editingUser) {
              setUsers(users.map(u => u.id === editingUser.id ? { ...u, user, role, pass: pass || u.pass } : u));
            } else {
              setUsers([...users, { id: `u-${Date.now()}`, user, pass, role }]);
            }
            setShowUserModal(false);
          }}>Enregistrer</Button>
        </div>
      </Modal>

    </div>
  );
};

export default App;
