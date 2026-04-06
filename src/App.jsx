import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Plus, Trash2, StickyNote, RefreshCw, Loader2, Feather, LogOut, Edit3, X, User } from 'lucide-react';

const CATEGORIES = [
  { id: 'General', label: 'General', color: 'indigo' },
  { id: 'Trabajo', label: 'Trabajo', color: 'blue' },
  { id: 'Personal', label: 'Personal', color: 'emerald' },
  { id: 'Urgente', label: 'Urgente/Importante', color: 'rose' },
  { id: 'Ideas', label: 'Ideas', color: 'orange' },
];

const COLORS = {
  indigo: { bg: 'bg-indigo-500/5', border: 'border-indigo-500/20', text: 'text-indigo-400', badge: 'bg-indigo-500/10 text-indigo-300 hover:border-indigo-500/30', btnActive: 'border-indigo-500/50 bg-indigo-500/20 text-indigo-300', focusRing: 'focus:ring-indigo-500/50' },
  blue: { bg: 'bg-blue-500/5', border: 'border-blue-500/20', text: 'text-blue-400', badge: 'bg-blue-500/10 text-blue-300 hover:border-blue-500/30', btnActive: 'border-blue-500/50 bg-blue-500/20 text-blue-300', focusRing: 'focus:ring-blue-500/50' },
  emerald: { bg: 'bg-emerald-500/5', border: 'border-emerald-500/20', text: 'text-emerald-400', badge: 'bg-emerald-500/10 text-emerald-300 hover:border-emerald-500/30', btnActive: 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300', focusRing: 'focus:ring-emerald-500/50' },
  rose: { bg: 'bg-rose-500/5', border: 'border-rose-500/20', text: 'text-rose-400', badge: 'bg-rose-500/10 text-rose-300 hover:border-rose-500/30', btnActive: 'border-rose-500/50 bg-rose-500/20 text-rose-300', focusRing: 'focus:ring-rose-500/50' },
  orange: { bg: 'bg-orange-500/5', border: 'border-orange-500/20', text: 'text-orange-400', badge: 'bg-orange-500/10 text-orange-300 hover:border-orange-500/30', btnActive: 'border-orange-500/50 bg-orange-500/20 text-orange-300', focusRing: 'focus:ring-orange-500/50' }
};

function App() {
  const [session, setSession] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [isLoginView, setIsLoginView] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [saving, setSaving] = useState(false);

  // Estados Edicion
  const [editingNote, setEditingNote] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState(CATEGORIES[0]);

  // Detectar Sesion al iniciar y si cambia el auth state
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingAuth(false);
      if (session) fetchNotes();
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchNotes();
      else setNotes([]);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Lógica de Autenticación
  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthLoading(true);

    try {
      if (isLoginView) {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: authPassword,
        });
        if (error) alert(error.message);
      } else {
        const { error } = await supabase.auth.signUp({
          email: authEmail,
          password: authPassword,
        });
        if (error) alert(error.message);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  // Lógica de Notas
  const fetchNotes = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('notas')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setNotes(data);
    }
    setLoading(false);
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    setSaving(true);
    const { data, error } = await supabase
      .from('notas')
      .insert([{ 
        title, 
        content, 
        category: selectedCategory.id, 
        color: selectedCategory.color 
      }])
      .select();

    if (!error && data) {
      setNotes([data[0], ...notes]);
      setTitle('');
      setContent('');
      setSelectedCategory(CATEGORIES[0]);
    } else {
      console.error(error);
      alert('Error guardando la nota');
    }
    setSaving(false);
  };

  const handleDeleteNote = async (id) => {
    const { error } = await supabase
      .from('notas')
      .delete()
      .eq('id', id);

    if (!error) {
      setNotes(notes.filter(note => note.id !== id));
    }
  };

  const startEditing = (note) => {
    setEditingNote(note);
    setEditTitle(note.title);
    setEditContent(note.content);
    // Find matching category object
    const matchCat = CATEGORIES.find(c => c.id === note.category) || CATEGORIES[0];
    setEditCategory(matchCat);
  };

  const handleUpdateNote = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    const { data, error } = await supabase
      .from('notas')
      .update({ 
        title: editTitle, 
        content: editContent,
        category: editCategory.id,
        color: editCategory.color
      })
      .eq('id', editingNote.id)
      .select();

    if (!error && data) {
      setNotes(notes.map((n) => (n.id === editingNote.id ? data[0] : n)));
      setEditingNote(null);
    } else {
      alert('Hubo un error editando la nota');
    }
    setSaving(false);
  };

  const formatDate = (dateString) => {
    const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('es-ES', options);
  };

  if (loadingAuth) {
    return <div className="min-h-screen flex items-center justify-center text-indigo-400"><Loader2 size={40} className="animate-spin" /></div>;
  }

  // --- VISTA NO AUTENTICADO ---
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-panel p-8 rounded-3xl w-full max-w-md relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-48 h-48 bg-purple-500/30 rounded-full blur-3xl -z-10"></div>
          <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-indigo-500/30 rounded-full blur-3xl -z-10"></div>
          
          <div className="text-center mb-8">
            <div className="mx-auto w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-indigo-400 mb-4 shadow-lg shadow-indigo-500/10">
              <Feather size={32} />
            </div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-300 to-purple-300">
              Antigravity Notes
            </h1>
            <p className="text-gray-400 mt-2 text-sm">{isLoginView ? 'Inicia sesión para ver tus ideas' : 'Regístrate y comienza a anotar'}</p>
          </div>

          <form onSubmit={handleAuth} className="flex flex-col gap-4">
            <input 
              type="email" 
              placeholder="tu@email.com" 
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500/50"
            />
            <input 
              type="password" 
              placeholder="Contraseña" 
              required
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500/50"
            />
            <button 
              type="submit" 
              disabled={authLoading}
              className="mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50 flex justify-center items-center gap-2"
            >
              {authLoading && <Loader2 size={16} className="animate-spin" />}
              {isLoginView ? 'Ingresar' : 'Crear Cuenta'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-500 border-t border-white/10 pt-4">
            {isLoginView ? '¿No tienes cuenta?' : '¿Ya tienes una cuenta?'} {' '}
            <button onClick={() => setIsLoginView(!isLoginView)} className="text-indigo-400 font-medium hover:text-indigo-300">
              {isLoginView ? 'Regístrate' : 'Inicia Sesión'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- VISTA AUTENTICADO ---
  return (
    <div className="min-h-screen px-4 py-10 md:px-10 max-w-7xl mx-auto">
      
      {/* Header Logueado */}
      <header className="flex flex-col md:flex-row justify-between items-center mb-10 pb-6 border-b border-white/10 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 glass-panel rounded-2xl bg-indigo-500/20 text-indigo-400">
            <Feather size={28} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
              Antigravity Notes
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 px-4 py-2 glass-panel border-white/10 rounded-full text-sm text-gray-400">
            <User size={14} className="text-purple-400" />
            {session.user.email}
          </div>
          <button onClick={fetchNotes} className="p-2.5 rounded-full hover:bg-white/5 transition-colors text-gray-300" title="Sincronizar">
            <RefreshCw size={18} className={loading && !saving ? "animate-spin" : ""} />
          </button>
          <button onClick={handleSignOut} className="flex items-center gap-2 px-4 py-2 text-sm rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors">
            <LogOut size={16} /> <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {/* Main Panel */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-0">
        
        {/* Panel Formulario */}
        <section className="lg:col-span-4 h-max lg:sticky lg:top-8">
          <div className="glass-panel p-6 rounded-3xl relative overflow-hidden transition-colors duration-500" style={{ boxShadow: `0 0 40px -10px var(--color-alpha)` }}>
            <div className={`absolute top-0 right-0 w-32 h-32 ${COLORS[selectedCategory.color]?.bg.replace('bg-','').replace('/5','/20')} rounded-full blur-3xl pointer-events-none transition-colors duration-500`}></div>
            
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-gray-200">
              <Plus size={20} className={COLORS[selectedCategory.color]?.text} /> Nueva Nota
            </h2>
            
            <form onSubmit={handleAddNote} className="flex flex-col gap-4 relative z-10">
              <input
                type="text"
                placeholder="Título de la nota..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={`bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 ${COLORS[selectedCategory.color]?.focusRing} transition-colors`}
              />
              <textarea
                placeholder="Escribe el contenido aquí..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                className={`bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 ${COLORS[selectedCategory.color]?.focusRing} resize-none transition-colors`}
              ></textarea>
              
              {/* Category selector */}
              <div className="mt-1 mb-2">
                <p className="text-sm text-gray-400 mb-2 font-medium">Categoría & Color</p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                        selectedCategory.id === cat.id 
                          ? COLORS[cat.color]?.btnActive 
                          : 'border-white/10 text-gray-400 hover:border-white/20 hover:bg-white/5'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                type="submit" 
                disabled={saving || (!title.trim() && !content.trim())}
                className="mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium py-3 px-4 rounded-xl shadow-lg shadow-indigo-900/20 active:scale-[0.98] transition-all disabled:opacity-50 flex justify-center gap-2"
              >
                {saving ? <Loader2 size={18} className="animate-spin" /> : null}
                Guadar Nota
              </button>
            </form>
          </div>
        </section>

        {/* Panel Notas */}
        <section className="lg:col-span-8">
          {loading && notes.length === 0 ? (
            <div className="flex justify-center py-20 text-indigo-400"><Loader2 size={40} className="animate-spin" /></div>
          ) : notes.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center border-dashed border-white/20">
              <div className="mx-auto w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-gray-500 mb-4"><StickyNote size={28} /></div>
              <h3 className="text-lg font-medium text-gray-300">Este espacio está vacío</h3>
              <p className="text-gray-500 mt-2 text-sm max-w-sm mx-auto">Tus notas brillantes ligadas a tu sesión aterrizarán aquí una vez las crees del lado izquierdo.</p>
            </div>
          ) : (
            <div className="columns-1 md:columns-2 gap-6 space-y-6">
              {notes.map(note => {
                const colorObj = COLORS[note.color || 'indigo'];
                
                return (
                <div key={note.id} className={`glass-card p-6 rounded-2xl group break-inside-avoid relative transition-colors ${colorObj?.border} ${colorObj?.bg}`}>
                  
                  {/* Actions */}
                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button onClick={() => startEditing(note)} className="p-2 bg-black/40 hover:bg-black/60 text-gray-300 border border-white/10 rounded-lg backdrop-blur-md transition-colors" title="Editar">
                      <Edit3 size={16} />
                    </button>
                    <button onClick={() => handleDeleteNote(note.id)} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg backdrop-blur-md transition-colors" title="Eliminar">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  
                  {/* Category Badge */}
                  {note.category && (
                    <div className="mb-3">
                      <span className={`inline-block text-xs px-2.5 py-1 rounded-full border border-transparent transition-colors ${colorObj?.badge}`}>
                        {note.category}
                      </span>
                    </div>
                  )}

                  {note.title && <h3 className="text-xl font-bold mb-3 pr-16 text-gray-100">{note.title}</h3>}
                  {note.content && <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">{note.content}</p>}
                  
                  <div className={`mt-5 pt-4 border-t border-white/5 text-xs flex justify-between items-center ${colorObj?.text} opacity-50`}>
                    <span>{formatDate(note.created_at)}</span>
                  </div>
                </div>
              )})}
            </div>
          )}
        </section>
      </main>

      {/* --- MODAL DE EDICION --- */}
      {editingNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setEditingNote(null)}></div>
          
          <div className="glass-panel p-6 rounded-3xl w-full max-w-lg relative z-10 animate-in fade-in zoom-in duration-200" style={{ border: `1px solid var(--color-${editCategory.color}-500)` }}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-100 flex items-center gap-2">
                <Edit3 size={20} className={COLORS[editCategory.color]?.text} /> Editando Nota
              </h2>
              <button onClick={() => setEditingNote(null)} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleUpdateNote} className="flex flex-col gap-4">
              <input
                type="text"
                placeholder="Título..."
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className={`bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 ${COLORS[editCategory.color]?.focusRing} transition-colors`}
              />
              <textarea
                placeholder="Contenido..."
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={5}
                className={`bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 ${COLORS[editCategory.color]?.focusRing} resize-none transition-colors`}
              ></textarea>
              
               <div className="mt-1 mb-2">
                <p className="text-sm text-gray-400 mb-2 font-medium">Categoría & Color</p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setEditCategory(cat)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                        editCategory.id === cat.id 
                          ? COLORS[cat.color]?.btnActive
                          : 'border-white/10 text-gray-400 hover:border-white/20 hover:bg-white/5'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-2">
                <button type="button" onClick={() => setEditingNote(null)} className="px-5 py-2.5 rounded-xl hover:bg-white/5 text-gray-400 transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className={`bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90 text-white font-medium py-2.5 px-6 rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2`}>
                  {saving && <Loader2 size={16} className="animate-spin" />} Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
