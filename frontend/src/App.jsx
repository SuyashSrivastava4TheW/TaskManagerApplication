import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownUp, ArrowRight, Check, CheckCheck, CircleHelp, ClipboardList, Clock3, LayoutDashboard, ListTodo, LogOut, Plus, Search, Settings2, Sparkles, Tag, Trash2, X } from 'lucide-react'
import api, { errorMessage } from './api'

const initialForm = { title: '', categoryId: '' }

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('taskflow_token'))
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem('taskflow_email') || '')
  const [authMode, setAuthMode] = useState('login')
  const [auth, setAuth] = useState({ name: '', email: '', password: '' })
  const [tasks, setTasks] = useState([])
  const [categories, setCategories] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(initialForm)

  const showNotice = message => { setNotice(message); window.setTimeout(() => setNotice(''), 3500) }

  async function loadTasks(nextPage = page, nextFilter = filter) {
    setLoading(true)
    try {
      const params = { page: nextPage, size: 8, sort: 'id,desc' }
      if (nextFilter !== 'all') params.completed = nextFilter === 'done'
      const { data } = await api.get('/tasks', { params })
      setTasks(data.content || [])
      setTotalPages(data.totalPages || 0)
      setPage(data.number || 0)
    } catch (e) {
      if (e.response?.status === 401 || e.response?.status === 403) logout()
      else showNotice(errorMessage(e))
    } finally { setLoading(false) }
  }

  async function loadCategories() {
    try { const { data } = await api.get('/category'); setCategories(data || []) }
    catch (e) { console.warn('Categories could not be loaded:', errorMessage(e)) }
  }

  useEffect(() => { if (token) { loadTasks(0, filter); loadCategories() } }, [token])
  useEffect(() => { if (token) loadTasks(0, filter) }, [filter])

  async function submitAuth(e) {
    e.preventDefault(); setAuthLoading(true)
    try {
      if (authMode === 'register') {
        await api.post('/auth/register', { name: auth.name, email: auth.email, password: auth.password })
      }
      const { data } = await api.post('/auth/login', { email: auth.email, password: auth.password })
      const newToken = data.Token || data.token
      if (!newToken) throw new Error('Login succeeded but the API did not return a token.')
      localStorage.setItem('taskflow_token', newToken)
      localStorage.setItem('taskflow_email', auth.email)
      setToken(newToken); setUserEmail(auth.email)
    } catch (e) { showNotice(errorMessage(e)) }
    finally { setAuthLoading(false) }
  }

  function logout() {
    localStorage.removeItem('taskflow_token'); localStorage.removeItem('taskflow_email')
    setToken(null); setTasks([]); setCategories([])
  }

  function openCreate() { setEditing(null); setForm(initialForm); setModal(true) }
  function openEdit(task) { setEditing(task); setForm({ title: task.title, categoryId: task.categoryId ?? '' }); setModal(true) }

  async function saveTask(e) {
    e.preventDefault()
    if (!form.title.trim()) return
    const payload = { title: form.title.trim(), completed: editing?.completed ?? false, categoryId: form.categoryId ? Number(form.categoryId) : null }
    try {
      if (editing) await api.put(`/tasks/${editing.id}`, payload)
      else await api.post('/tasks', payload)
      setModal(false); showNotice(editing ? 'Task updated' : 'Task created'); loadTasks(page, filter)
    } catch (e) { showNotice(errorMessage(e)) }
  }

  async function toggleTask(task) {
    try {
      await api.put(`/tasks/${task.id}`, { title: task.title, completed: !task.completed, categoryId: task.categoryId })
      loadTasks(page, filter)
    } catch (e) { showNotice(errorMessage(e)) }
  }

  async function deleteTask(id) {
    if (!window.confirm('Delete this task? This cannot be undone.')) return
    try { await api.delete(`/tasks/${id}`); showNotice('Task deleted'); loadTasks(page, filter) }
    catch (e) { showNotice(errorMessage(e)) }
  }

  const visibleTasks = useMemo(() => tasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase())), [tasks, search])
  const completedCount = tasks.filter(t => t.completed).length
  const pendingCount = tasks.filter(t => !t.completed).length
  const completion = tasks.length ? Math.round(completedCount / tasks.length * 100) : 0

  if (!token) return <main className="auth-shell">
    <div className="auth-art"><div className="brand brand-light"><span className="brand-mark"><CheckCheck size={20}/></span> taskflow</div><div className="art-copy"><span className="eyebrow">MAKE SPACE FOR WHAT MATTERS</span><h1>Less busywork.<br/><em>More progress.</em></h1><p>A calmer way to organize your day, stay focused, and get things done.</p><div className="art-card"><div className="art-card-top"><span>YOUR DAY, IN FOCUS</span><Sparkles size={16}/></div><div className="art-task"><span className="fake-check"><Check size={13}/></span><span>Plan the week ahead</span><span className="fake-tag">Personal</span></div><div className="art-task"><span className="fake-check"><Check size={13}/></span><span>Ship the new project</span><span className="fake-tag purple">Work</span></div><div className="art-task muted"><span className="fake-empty"></span><span>Take a proper break</span></div></div></div><div className="art-footer">A little progress every day adds up.</div></div>
    <div className="auth-panel"><div className="auth-mobile-brand brand"><span className="brand-mark"><CheckCheck size={20}/></span> taskflow</div><form className="auth-form" onSubmit={submitAuth}><span className="eyebrow">{authMode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span><h2>{authMode === 'login' ? 'Sign in to TaskFlow' : 'Create your account'}</h2><p className="muted-text">{authMode === 'login' ? 'Pick up right where you left off.' : 'Your more organized day starts here.'}</p>
      {authMode === 'register' && <label>Your name<input required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})} placeholder="Alex Morgan"/></label>}
      <label>Email address<input required type="email" value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})} placeholder="you@example.com"/></label>
      <label>Password<input required minLength={authMode === 'register' ? 8 : 1} type="password" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})} placeholder="Enter your password"/></label>
      <button className="primary-btn full-btn" disabled={authLoading}>{authLoading ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={17}/></button>
      <p className="switch-auth">{authMode === 'login' ? "Don't have an account?" : 'Already have an account?'} <button type="button" onClick={()=>setAuthMode(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'Create one' : 'Sign in'}</button></p>
    </form><span className="auth-legal">Simple tasks. Clear mind. Better days.</span></div>
    {notice && <div className="toast">{notice}</div>}
  </main>

  return <div className="app-shell">
    <aside className="sidebar"><a className="brand" href="#"><span className="brand-mark"><CheckCheck size={20}/></span> taskflow</a><div className="side-label">WORKSPACE</div><button className="nav-item active"><LayoutDashboard size={18}/> Overview</button><div className="side-label list-label">TASK VIEWS</div>
      <button className={'nav-item '+(filter==='all'?'selected':'')} onClick={()=>setFilter('all')}><ListTodo size={18}/> All tasks <span className="nav-count">{tasks.length}</span></button><button className={'nav-item '+(filter==='pending'?'selected':'')} onClick={()=>setFilter('pending')}><Clock3 size={18}/> In progress</button><button className={'nav-item '+(filter==='done'?'selected':'')} onClick={()=>setFilter('done')}><CheckCircleIcon/> Completed</button>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Keep it simple.</strong><p>Small steps lead to big things. Focus on one task at a time.</p></div><button className="profile-row" onClick={logout}><span className="avatar">{(userEmail[0]||'U').toUpperCase()}</span><span className="profile-info"><strong>{userEmail.split('@')[0]}</strong><small>{userEmail}</small></span><LogOut size={17}/></button></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div><div className="top-actions"><span className="today-label">{new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</span><span className="avatar small">{(userEmail[0]||'U').toUpperCase()}</span></div></header>
      <div className="content"><div className="welcome-row"><div><span className="eyebrow">YOUR PERSONAL WORKSPACE</span><h1>Good {new Date().getHours()<12?'morning':new Date().getHours()<18?'afternoon':'evening'} <span className="wave">✦</span></h1><p>Here's what's happening with your tasks today.</p></div><button className="primary-btn" onClick={openCreate}><Plus size={18}/> New task</button></div>
      <section className="stats-grid"><StatCard icon={<ClipboardList size={19}/>} label="Total tasks" value={tasks.length} note="On this page" tone="violet"/><StatCard icon={<Activity size={19}/>} label="In progress" value={pendingCount} note="Keep the momentum" tone="orange"/><StatCard icon={<CheckCheck size={19}/>} label="Completed" value={completedCount} note="Nice work!" tone="green"/><div className="stat-card progress-card"><div className="stat-top"><span className="stat-icon blue"><ArrowDownUp size={19}/></span><span className="stat-note">Current page</span></div><div className="stat-value">{completion}<small>%</small></div><div className="progress-track"><span style={{width:completion+'%'}}/></div><div className="progress-caption">Completion rate</div></div></section>
      <section className="tasks-panel"><div className="panel-heading"><div><h2>Your tasks</h2><p>Stay on top of the things that matter.</p></div><div className="task-tools"><div className="search-box"><Search size={16}/><input placeholder="Search tasks…" value={search} onChange={e=>setSearch(e.target.value)}/>{search && <button onClick={()=>setSearch('')}><X size={14}/></button>}</div></div></div>
      <div className="filter-row"><div className="filter-tabs">{[['all','All tasks'],['pending','In progress'],['done','Completed']].map(([key,label])=><button key={key} className={filter===key?'chosen':''} onClick={()=>setFilter(key)}>{label}</button>)}</div><span className="result-count">{visibleTasks.length} shown</span></div>
      <div className="task-list">{loading ? <div className="empty-state"><div className="spinner"/><p>Loading your tasks…</p></div> : visibleTasks.length ? visibleTasks.map(task=><article className={'task-row '+(task.completed?'task-done':'')} key={task.id}><button className={'task-check '+(task.completed?'checked':'')} onClick={()=>toggleTask(task)} aria-label="Toggle task">{task.completed && <Check size={14}/>}</button><button className="task-title" onClick={()=>openEdit(task)}><span>{task.title}</span><small>{task.categoryName || 'No category'}</small></button><span className={'status-pill '+(task.completed?'status-done':'status-pending')}>{task.completed?'Completed':'In progress'}</span><div className="task-actions"><button title="Edit task" onClick={()=>openEdit(task)}><Settings2 size={16}/></button><button title="Delete task" onClick={()=>deleteTask(task.id)}><Trash2 size={16}/></button></div></article>) : <div className="empty-state"><div className="empty-icon"><ListTodo size={25}/></div><h3>{search?'No matching tasks':'Nothing on your list yet'}</h3><p>{search?'Try another search term.':'Add a task to get your day moving.'}</p>{!search && <button className="secondary-btn" onClick={openCreate}><Plus size={16}/> Create your first task</button>}</div>}</div>
      <div className="pagination"><span>Page {totalPages ? page+1 : 0} of {totalPages}</span><div><button disabled={page===0 || loading} onClick={()=>loadTasks(page-1,filter)}>Previous</button><button disabled={page+1>=totalPages || loading} onClick={()=>loadTasks(page+1,filter)}>Next <ArrowRight size={14}/></button></div></div>
      </section><footer className="page-footer">Made for a clearer mind. <Sparkles size={14}/></footer></div>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><form className="task-modal" onSubmit={saveTask}><div className="modal-head"><div><span className="eyebrow">{editing?'MAKE AN UPDATE':'MAKE IT HAPPEN'}</span><h2>{editing?'Edit task':'Create a task'}</h2></div><button type="button" className="icon-btn" onClick={()=>setModal(false)}><X size={19}/></button></div><label>Task title<input autoFocus required maxLength={180} placeholder="What needs to get done?" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Category<select value={form.categoryId} onChange={e=>setForm({...form,categoryId:e.target.value})}><option value="">No category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setModal(false)}>Cancel</button><button className="primary-btn">{editing?'Save changes':'Add task'} <ArrowRight size={16}/></button></div></form></div>}
    {notice && <div className="toast">{notice}</div>}
  </div>
}

function CheckCircleIcon(){return <CheckCheck size={18}/>}
function StatCard({icon,label,value,note,tone}){return <div className="stat-card"><div className="stat-top"><span className={'stat-icon '+tone}>{icon}</span><span className="stat-note">{note}</span></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div></div>}

export default App