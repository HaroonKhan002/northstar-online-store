import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import api, { imageUrl } from "./api";

const money = amount => `Rs. ${Number(amount || 0).toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
  });
  const [cartCount, setCartCount] = useState(0);

  async function refreshCartCount() {
    if (!user || user.role !== "customer") return setCartCount(0);
    try {
      const { data } = await api.get("/cart");
      setCartCount(data.reduce((sum, item) => sum + item.quantity, 0));
    } catch { setCartCount(0); }
  }

  useEffect(() => { refreshCartCount(); }, [user]);

  function login(data) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setCartCount(0);
  }

  return <>
    <header className="topbar">
      <Link className="brand" to="/">NORTHSTAR<span>.</span></Link>
      <nav>
        <Link to="/">Home</Link>
        <Link to="/products">Shop</Link>
        {user?.role === "customer" && <><Link to="/account">Account</Link><Link to="/orders">My orders</Link></>}
        {user?.role === "admin" && <Link to="/admin">Admin panel</Link>}
        {user?.role === "customer" && <Link to="/cart">Cart ({cartCount})</Link>}
        {user ? <><span className="hello">Hi, {user.name.split(" ")[0]}</span><button className="link-button" onClick={logout}>Logout</button></>
          : <><Link to="/login">Login</Link><Link className="nav-cta" to="/register">Create account</Link></>}
      </nav>
    </header>

    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/products" element={<Products refreshCartCount={refreshCartCount} />} />
      <Route path="/products/:id" element={<ProductDetails refreshCartCount={refreshCartCount} />} />
      <Route path="/cart" element={<CustomerOnly user={user}><Cart refreshCartCount={refreshCartCount} /></CustomerOnly>} />
      <Route path="/checkout" element={<CustomerOnly user={user}><Checkout refreshCartCount={refreshCartCount} /></CustomerOnly>} />
      <Route path="/orders" element={<CustomerOnly user={user}><Orders /></CustomerOnly>} />
      <Route path="/account" element={<CustomerOnly user={user}><Account user={user} /></CustomerOnly>} />
      <Route path="/login" element={<Login onLogin={login} />} />
      <Route path="/register" element={<Register onLogin={login} />} />
      <Route path="/admin-login" element={<Login onLogin={login} adminMode />} />
      <Route path="/admin/*" element={<AdminOnly user={user}><Admin /></AdminOnly>} />
      <Route path="*" element={<NotFound />} />
    </Routes>

    <footer><div className="footer-inner"><div><b className="brand">NORTHSTAR<span>.</span></b><p>Everyday essentials, thoughtfully selected.</p></div><div><b>Explore</b><p><Link to="/products">All products</Link></p><p><Link to="/account">My account</Link></p></div><div><b>Support</b><p>support@northstar.store</p><p>Mon–Sat · 9am–6pm</p></div></div><small>© 2026 Northstar Store · University semester project</small></footer>
  </>;
}

function CustomerOnly({ user, children }) {
  return user?.role === "customer" ? children : <Navigate to="/login" replace />;
}
function AdminOnly({ user, children }) {
  return user?.role === "admin" ? children : <Navigate to="/admin-login" replace />;
}

function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api.get("/products").then(r => setProducts(r.data.slice(0, 4))).catch(() => {});
    api.get("/categories").then(r => setCategories(r.data)).catch(() => {});
  }, []);
  return <main>
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow">THE EVERYDAY EDIT</span><h1>Good things.<br/><em>Better living.</em></h1><p>Discover useful, well-made products for the moments that make up your day.</p><Link className="button" to="/products">Explore the collection <span>↗</span></Link></div>
      <div className="hero-art"><div className="hero-circle"></div><img src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?w=1000" alt="Minimal home and lifestyle products"/></div>
    </section>
    <section className="section"><div className="section-heading"><div><span className="eyebrow">SHOP YOUR WAY</span><h2>Explore categories</h2></div><Link to="/products">View all products ↗</Link></div>
      <div className="category-row">{categories.map((c, i) => <Link className="category-tile" key={c.id} to={`/products?category=${c.id}`}><span>0{i + 1}</span><b>{c.name}</b><span className="tile-arrow">↗</span></Link>)}</div>
    </section>
    <section className="section featured"><div className="section-heading"><div><span className="eyebrow">CURATED FOR YOU</span><h2>Featured products</h2></div><Link to="/products">Shop everything ↗</Link></div>
      <ProductGrid products={products} />
    </section>
    <section className="statement"><span className="eyebrow">A LITTLE MORE THOUGHTFUL</span><h2>Less noise. More<br/><em>good choices.</em></h2><p>Simple shopping, clear details, and products picked to earn their place in your home.</p></section>
  </main>;
}

function ProductGrid({ products, onAdd }) {
  if (!products.length) return <p className="empty">No products yet. The store admin can add products from the admin panel.</p>;
  return <div className="product-grid">{products.map(p => <article className="product-card" key={p.id}>
    <Link to={`/products/${p.id}`} className="product-image"><img src={imageUrl(p.image_url)} alt={p.name}/><span>View item ↗</span></Link>
    <div className="product-meta"><div><small>{p.category_name || "Collection"}</small><Link to={`/products/${p.id}`}><h3>{p.name}</h3></Link></div><b>{money(p.price)}</b></div>
    {onAdd && <button className="text-action" onClick={() => onAdd(p.id)}>Add to cart +</button>}
  </article>)}</div>;
}

function Products({ refreshCartCount }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  async function load() {
    const { data } = await api.get("/products", { params: { search, category } });
    setProducts(data);
  }
  useEffect(() => { api.get("/categories").then(r => setCategories(r.data)); }, []);
  useEffect(() => { load().catch(() => setMessage("Could not load products. Is the backend running?")); }, [search, category]);
  async function add(id) {
    try { await api.post("/cart", { product_id: id, quantity: 1 }); setMessage("Added to your cart."); refreshCartCount(); }
    catch (e) { setMessage(e.response?.data?.message || "Please log in to add items."); }
  }
  return <main className="page"><div className="page-intro"><span className="eyebrow">THE NORTHSTAR COLLECTION</span><h1>Find your next<br/><em>favourite thing.</em></h1></div>
    <div className="filter-bar"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..." /><select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}</select></div>
    {message && <p className="notice">{message}</p>}<ProductGrid products={products} onAdd={add}/>
  </main>;
}

function ProductDetails({ refreshCartCount }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [message, setMessage] = useState("");
  useEffect(() => { api.get(`/products/${id}`).then(r => setProduct(r.data)).catch(() => setMessage("Product not found.")); }, [id]);
  async function add() {
    try { await api.post("/cart", { product_id: product.id, quantity: 1 }); setMessage("Added to your cart."); refreshCartCount(); }
    catch (e) { setMessage(e.response?.data?.message || "Please log in first."); }
  }
  if (!product) return <main className="page">{message || "Loading product..."}</main>;
  return <main className="page detail-layout"><div className="detail-image"><img src={imageUrl(product.image_url)} alt={product.name}/></div><div className="detail-copy"><span className="eyebrow">{product.category_name || "NORTHSTAR COLLECTION"}</span><h1>{product.name}</h1><h2>{money(product.price)}</h2><p>{product.description}</p><p className="stock">{product.stock > 0 ? `${product.stock} in stock` : "Currently out of stock"}</p><button className="button" disabled={product.stock < 1} onClick={add}>Add to cart +</button>{message && <p className="notice">{message}</p>}</div></main>;
}

function Cart({ refreshCartCount }) {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  async function load() { const { data } = await api.get("/cart"); setItems(data); }
  useEffect(() => { load().catch(() => {}); }, []);
  async function update(id, quantity) {
    try { if (quantity < 1) await api.delete(`/cart/${id}`); else await api.put(`/cart/${id}`, { quantity }); await load(); refreshCartCount(); }
    catch (e) { setMessage(e.response?.data?.message || "Could not update cart."); }
  }
  const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  return <main className="page"><span className="eyebrow">YOUR SELECTION</span><h1>Your shopping <em>bag.</em></h1>{message && <p className="notice">{message}</p>}
    {!items.length ? <div className="empty-panel"><h2>Your cart is waiting.</h2><p>Add something you love and it will appear here.</p><Link className="button" to="/products">Browse products</Link></div> :
    <div className="cart-layout"><div>{items.map(item => <div className="cart-item" key={item.product_id}><img src={imageUrl(item.image_url)} alt={item.name}/><div className="cart-info"><b>{item.name}</b><span>{money(item.price)}</span><small>{item.stock} available</small></div><div className="quantity"><button onClick={() => update(item.product_id, item.quantity - 1)}>−</button><span>{item.quantity}</span><button onClick={() => update(item.product_id, item.quantity + 1)}>+</button></div><b>{money(item.price * item.quantity)}</b><button className="remove" onClick={() => update(item.product_id, 0)}>Remove</button></div>)}</div>
      <aside className="summary"><span className="eyebrow">ORDER SUMMARY</span><div><span>Subtotal</span><b>{money(total)}</b></div><div><span>Delivery</span><b>Calculated by seller</b></div><hr/><div className="total"><span>Total</span><b>{money(total)}</b></div><Link className="button full" to="/checkout">Continue to checkout ↗</Link></aside></div>}
  </main>;
}

function Checkout({ refreshCartCount }) {
  const [form, setForm] = useState({ delivery_name: "", phone: "", address: "", city: "" });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  function change(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  async function submit(e) {
    e.preventDefault();
    try {
      const { data } = await api.post("/orders", form);
      refreshCartCount();
      navigate("/orders", { state: { message: `Order #${data.order_id} placed successfully.` } });
    } catch (error) { setMessage(error.response?.data?.message || "Could not place order."); }
  }
  return <main className="page narrow"><span className="eyebrow">ALMOST THERE</span><h1>Delivery <em>details.</em></h1><form className="form-card" onSubmit={submit}><Field label="Recipient name" name="delivery_name" value={form.delivery_name} onChange={change}/><Field label="Phone number" name="phone" value={form.phone} onChange={change}/><Field label="Street address" name="address" value={form.address} onChange={change}/><Field label="City" name="city" value={form.city} onChange={change}/><p className="muted">Payment method: Cash on Delivery (demo project).</p>{message && <p className="error">{message}</p>}<button className="button full">Place order ↗</button></form></main>;
}

function Orders() {
  const [orders, setOrders] = useState([]);
  const [message, setMessage] = useState("");
  const location = useLocation();
  useEffect(() => { setMessage(location.state?.message || ""); api.get("/orders/mine").then(r => setOrders(r.data)).catch(() => {}); }, []);
  return <main className="page"><span className="eyebrow">YOUR ACCOUNT</span><h1>Order <em>history.</em></h1>{message && <p className="success">{message}</p>}
    {!orders.length ? <p className="empty">You have not placed an order yet.</p> : <div className="orders-list">{orders.map(o => <article className="order-card" key={o.id}><div className="order-head"><b>Order #{o.id}</b><span className={`status ${o.status.toLowerCase()}`}>{o.status}</span><b>{money(o.total_amount)}</b></div><small>{new Date(o.created_at).toLocaleString()}</small>{o.items?.map(item => <p key={item.id}>{item.product_name} × {item.quantity} <span>{money(item.unit_price * item.quantity)}</span></p>)}</article>)}</div>}
  </main>;
}

function Account({ user }) {
  return <main className="page narrow"><span className="eyebrow">YOUR DETAILS</span><h1>My <em>account.</em></h1><div className="form-card"><p><small>NAME</small><b>{user?.name}</b></p><p><small>EMAIL</small><b>{user?.email}</b></p><p><small>ACCOUNT TYPE</small><b>Customer</b></p><Link to="/orders" className="button">View my orders</Link></div></main>;
}

function Field({ label, ...props }) {
  return <label className="field"><span>{label}</span><input required {...props}/></label>;
}

function Login({ onLogin, adminMode = false }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault();
    try {
      const { data } = await api.post("/auth/login", form);
      if (adminMode && data.user.role !== "admin") return setMessage("This account is not an admin account.");
      if (!adminMode && data.user.role === "admin") return setMessage("Please use the admin login page.");
      onLogin(data);
      navigate(data.user.role === "admin" ? "/admin" : "/");
    } catch (error) { setMessage(error.response?.data?.message || "Login failed."); }
  }
  return <main className="page narrow"><span className="eyebrow">{adminMode ? "STAFF ACCESS" : "WELCOME BACK"}</span><h1>{adminMode ? "Admin " : "Good to see "}<em>{adminMode ? "sign in." : "you."}</em></h1><form className="form-card" onSubmit={submit}><Field label="Email" name="email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/><Field label="Password" name="password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/>{message && <p className="error">{message}</p>}<button className="button full">Sign in ↗</button>{!adminMode && <p className="muted">New here? <Link to="/register">Create an account</Link></p>}</form></main>;
}

function Register({ onLogin }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault();
    try { const { data } = await api.post("/auth/register", form); onLogin(data); navigate("/"); }
    catch (error) { setMessage(error.response?.data?.message || "Registration failed."); }
  }
  return <main className="page narrow"><span className="eyebrow">JOIN NORTHSTAR</span><h1>Create your <em>account.</em></h1><form className="form-card" onSubmit={submit}><Field label="Full name" name="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/><Field label="Email" name="email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/><Field label="Password (min. 6 characters)" name="password" type="password" minLength="6" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/>{message && <p className="error">{message}</p>}<button className="button full">Create account ↗</button></form></main>;
}

function Admin() {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState({});
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [message, setMessage] = useState("");
  const emptyProduct = { name: "", description: "", price: "", stock: "", category_id: "", image_url: "" };
  const [form, setForm] = useState(emptyProduct);
  const [editing, setEditing] = useState(null);
  const [categoryName, setCategoryName] = useState("");
  const [imageFile, setImageFile] = useState(null);

  async function loadAll() {
    const [s, p, c, o, u] = await Promise.all([
      api.get("/admin/dashboard"), api.get("/products"), api.get("/categories"), api.get("/orders"), api.get("/admin/customers")
    ]);
    setStats(s.data); setProducts(p.data); setCategories(c.data); setOrders(o.data); setCustomers(u.data);
  }
  useEffect(() => { loadAll().catch(() => setMessage("Could not load admin data.")); }, []);

  function editProduct(p) {
    setEditing(p.id);
    setForm({ name: p.name, description: p.description || "", price: p.price, stock: p.stock, category_id: p.category_id || "", image_url: p.image_url || "" });
    setTab("products");
    window.scrollTo(0, 0);
  }
  async function saveProduct(e) {
    e.preventDefault();
    try {
      let image_url = form.image_url;
      if (imageFile) {
        const body = new FormData(); body.append("image", imageFile);
        const uploaded = await api.post("/upload", body, { headers: { "Content-Type": "multipart/form-data" } });
        image_url = uploaded.data.image_url;
      }
      const payload = { ...form, image_url, category_id: form.category_id || null };
      if (editing) await api.put(`/products/${editing}`, payload);
      else await api.post("/products", payload);
      setForm(emptyProduct); setEditing(null); setImageFile(null); setMessage("Product saved successfully."); await loadAll();
    } catch (error) { setMessage(error.response?.data?.message || "Could not save product."); }
  }
  async function deleteProduct(id) {
    if (!window.confirm("Delete this product from the store?")) return;
    try { await api.delete(`/products/${id}`); setMessage("Product deleted."); await loadAll(); }
    catch (e) { setMessage(e.response?.data?.message || "Could not delete product."); }
  }
  async function saveCategory(e) {
    e.preventDefault();
    try { await api.post("/categories", { name: categoryName }); setCategoryName(""); setMessage("Category added."); await loadAll(); }
    catch (e) { setMessage(e.response?.data?.message || "Could not add category."); }
  }
  async function renameCategory(category) {
    const newName = window.prompt("Enter the new category name:", category.name);
    if (!newName || !newName.trim()) return;
    try { await api.put(`/categories/${category.id}`, { name: newName.trim() }); setMessage("Category updated."); await loadAll(); }
    catch (e) { setMessage(e.response?.data?.message || "Could not update category."); }
  }
  async function deleteCategory(category) {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    try { await api.delete(`/categories/${category.id}`); setMessage("Category deleted."); await loadAll(); }
    catch (e) { setMessage(e.response?.data?.message || "Could not delete category."); }
  }
  async function updateStatus(id, status) {
    try { await api.put(`/orders/${id}/status`, { status }); setMessage("Order status updated."); await loadAll(); }
    catch (e) { setMessage(e.response?.data?.message || "Could not update status."); }
  }

  return <main className="admin-page"><aside className="admin-side"><span className="eyebrow">NORTHSTAR / CONTROL</span><h2>Admin<br/><em>workspace.</em></h2>{[["overview","Overview"],["products","Products"],["categories","Categories"],["orders","Orders"],["customers","Customers"]].map(([key,label]) => <button key={key} className={tab===key?"active":""} onClick={() => setTab(key)}>{label} <span>↗</span></button>)}<Link to="/" className="back-store">← Back to store</Link></aside>
    <section className="admin-content"><div className="admin-top"><div><span className="eyebrow">MANAGE YOUR STORE</span><h1>{tab.charAt(0).toUpperCase()+tab.slice(1)}</h1></div><span className="admin-tag">ADMINISTRATOR</span></div>{message && <p className="notice">{message}</p>}
      {tab==="overview" && <div className="stats-grid">{Object.entries(stats).map(([key,value]) => <div className="stat-card" key={key}><span>{key}</span><b>{value}</b></div>)}</div>}
      {tab==="products" && <><form className="admin-form" onSubmit={saveProduct}><h3>{editing?"Edit product":"Add a product"}</h3><div className="admin-fields"><Field label="Product name" name="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/><Field label="Price (PKR)" name="price" type="number" min="0" step="0.01" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/><Field label="Stock" name="stock" type="number" min="0" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/><label className="field"><span>Category</span><select value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">No category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div><label className="field"><span>Description</span><textarea rows="3" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label className="field"><span>Product image</span><input type="file" accept="image/*" onChange={e=>setImageFile(e.target.files[0])}/></label><label className="field"><span>Or image URL</span><input value={form.image_url} onChange={e=>setForm({...form,image_url:e.target.value})}/></label><div className="button-row"><button className="button">{editing?"Update product":"Add product"}</button>{editing && <button type="button" className="button secondary" onClick={()=>{setEditing(null);setForm(emptyProduct);}}>Cancel</button>}</div></form><DataTable headers={["Product","Price","Stock","Actions"]}>{products.map(p=><tr key={p.id}><td>{p.name}</td><td>{money(p.price)}</td><td>{p.stock}</td><td><button className="small-action" onClick={()=>editProduct(p)}>Edit</button><button className="small-action danger" onClick={()=>deleteProduct(p.id)}>Delete</button></td></tr>)}</DataTable></>}
      {tab==="categories" && <><form className="inline-form" onSubmit={saveCategory}><Field label="New category name" value={categoryName} onChange={e=>setCategoryName(e.target.value)} required/><button className="button">Add category</button></form><DataTable headers={["Category","ID","Actions"]}>{categories.map(c=><tr key={c.id}><td>{c.name}</td><td>{c.id}</td><td><button className="small-action" onClick={()=>renameCategory(c)}>Edit</button><button className="small-action danger" onClick={()=>deleteCategory(c)}>Delete</button></td></tr>)}</DataTable></>}
      {tab==="orders" && <DataTable headers={["Order","Customer","Total","Status","Update"]}>{orders.map(o=><tr key={o.id}><td>#{o.id}<small>{new Date(o.created_at).toLocaleDateString()}</small></td><td>{o.customer_name}<small>{o.customer_email}</small></td><td>{money(o.total_amount)}<small>{o.items?.map(item => `${item.product_name} × ${item.quantity}`).join(", ")}</small></td><td><span className="status">{o.status}</span></td><td><select value={o.status} onChange={e=>updateStatus(o.id,e.target.value)}>{["Pending","Processing","Shipped","Delivered","Cancelled"].map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</DataTable>}
      {tab==="customers" && <DataTable headers={["Customer","Email","Joined"]}>{customers.map(c=><tr key={c.id}><td>{c.name}</td><td>{c.email}</td><td>{new Date(c.created_at).toLocaleDateString()}</td></tr>)}</DataTable>}
    </section></main>;
}

function DataTable({ headers, children }) {
  return <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function NotFound() { return <main className="page"><h1>Page not <em>found.</em></h1><Link to="/">Return home</Link></main>; }

// Hooks used by page components.
import { useLocation, useParams } from "react-router-dom";

export default App;
