import { useEffect, useMemo, useState } from "react";
import { ShoppingCart, Search, Plus, Minus, Trash2, Menu, X, Package, Truck, ClipboardList } from "lucide-react";

type Product = { id: string; name: string; category: string; description: string; price: number; cost: number; stock: number; image_url: string; active: boolean; featured: boolean };
type Line = { productId: string; quantity: number };
type Order = { id: string; date: string; customer: string; phone: string; address: string; locality: string; items: { productId: string; name: string; quantity: number; price: number }[]; total: number; status: string; driver: string; cashReceived: number | null };
type Driver = { id: string; name: string; phone: string };
type Data = { products: Product[]; orders: Order[]; drivers: Driver[]; shipping: number; whatsapp: string; storeName: string };

const KEY = "mi-tienda-reparada";
const cats = ["Alimentos", "Bebidas", "Aseo personal", "Productos de limpieza", "Productos para el hogar", "Otros productos"];
const statuses = ["Nuevo", "Pendiente", "Preparando", "Listo para reparto", "Asignado", "En camino", "Entregado", "No entregado", "Cancelado"];
const starter: Product[] = [
  { id:"1",name:"Arroz",category:"Alimentos",description:"Arroz para el consumo diario.",price:2.49,cost:1.6,stock:25,image_url:"",active:true,featured:true },
  { id:"2",name:"Agua",category:"Bebidas",description:"Agua embotellada.",price:1,cost:.45,stock:40,image_url:"",active:true,featured:true },
  { id:"3",name:"Jabón de baño",category:"Aseo personal",description:"Jabón para uso diario.",price:1.75,cost:1,stock:18,image_url:"",active:true,featured:false },
  { id:"4",name:"Detergente",category:"Productos de limpieza",description:"Detergente para la ropa.",price:4.5,cost:3,stock:12,image_url:"",active:true,featured:false },
  { id:"5",name:"Papel toalla",category:"Productos para el hogar",description:"Paquete de papel toalla.",price:3.25,cost:2.2,stock:14,image_url:"",active:true,featured:false }
];
function load(): Data {
  try { const value = localStorage.getItem(KEY); if (value) return JSON.parse(value) as Data; } catch { /* datos locales inválidos */ }
  return { products: starter, orders: [], drivers: [], shipping: 0, whatsapp: "", storeName: "Mi tienda" };
}
const blank = () => ({ name:"", category:"Alimentos", description:"", price:0, cost:0, stock:0, image_url:"", active:true, featured:false });

export default function App() {
  const [data,setData] = useState<Data>(load);
  const [admin,setAdmin] = useState(false);
  const [tab,setTab] = useState("Resumen");
  const [search,setSearch] = useState("");
  const [category,setCategory] = useState("Todos");
  const [cart,setCart] = useState<Line[]>([]);
  const [cartOpen,setCartOpen] = useState(false);
  const [checkout,setCheckout] = useState(false);
  const [message,setMessage] = useState("");
  const [customer,setCustomer] = useState({name:"",phone:"",address:"",locality:"",references:""});
  const [productForm,setProductForm] = useState(blank());
  const [editing,setEditing] = useState("");
  const [driverForm,setDriverForm] = useState({name:"",phone:""});
  const [settingsForm,setSettingsForm] = useState({storeName:data.storeName,whatsapp:data.whatsapp,shipping:data.shipping});
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(data));},[data]);
  const products = data.products;
  const visible = useMemo(()=>products.filter(p=>p.active&&(category==="Todos"||p.category===category)&&(`${p.name} ${p.description}`).toLowerCase().includes(search.toLowerCase())),[products,category,search]);
  const lines = cart.map(l=>({...l,product:products.find(p=>p.id===l.productId)})).filter((l):l is Line & {product:Product}=>Boolean(l.product));
  const subtotal = lines.reduce((s,l)=>s+l.quantity*l.product.price,0);
  const total = subtotal+(lines.length?data.shipping:0);
  const money = (n:number)=>`$${n.toFixed(2)}`;
  function updateProduct(id:string,changes:Partial<Product>){setData(d=>({...d,products:d.products.map(p=>p.id===id?{...p,...changes}:p)}));}
  function add(p:Product){if(p.stock<1){setMessage("Producto agotado.");return;}setCart(old=>{const found=old.find(x=>x.productId===p.id);return found?old.map(x=>x.productId===p.id?{...x,quantity:Math.min(x.quantity+1,p.stock)}:x):[...old,{productId:p.id,quantity:1}];});}
  function placeOrder(){
    if(!lines.length)return;
    if(!customer.name.trim()||!customer.phone.trim()||!customer.address.trim()||!customer.locality.trim()){setMessage("Completa nombre, teléfono, dirección y localidad.");return;}
    const order:Order={id:"PED-"+Date.now().toString().slice(-8),date:new Date().toISOString(),customer:customer.name,phone:customer.phone,address:customer.address,locality:customer.locality,items:lines.map(l=>({productId:l.product.id,name:l.product.name,quantity:l.quantity,price:l.product.price})),total,status:"Nuevo",driver:"",cashReceived:null};
    setData(d=>({...d,orders:[order,...d.orders],products:d.products.map(p=>{const l=lines.find(x=>x.product.id===p.id);return l?{...p,stock:p.stock-l.quantity}:p;})}));
    const text=[`Reserva ${order.id}`,...order.items.map(i=>`${i.quantity} x ${i.name} ${money(i.price*i.quantity)}`),`Total: ${money(total)}`,`Nombre: ${customer.name}`,`Teléfono: ${customer.phone}`,`Dirección: ${customer.address}, ${customer.locality}`,`Referencias: ${customer.references||"Ninguna"}`,"Pago: efectivo al recibir"].join("\n");
    setCart([]);setCheckout(false);setCartOpen(false);setCustomer({name:"",phone:"",address:"",locality:"",references:""});setMessage("Reserva guardada. Puedes enviar el detalle por WhatsApp.");
    window.open(`https://wa.me/${data.whatsapp.replace(/\D/g,"")}?text=${encodeURIComponent(text)}`,"_blank");
  }
  function saveProduct(){
    if(!productForm.name.trim()||productForm.price<=0){setMessage("Indica nombre y precio válido.");return;}
    if(editing)updateProduct(editing,productForm);
    else setData(d=>({...d,products:[{...productForm,id:crypto.randomUUID()},...d.products]}));
    setProductForm(blank());setEditing("");setMessage("Producto guardado.");
  }
  const tabs=["Resumen","Productos","Inventario","Reservas","Repartidores","Efectivo","Configuración"];
  return <div className="app">
    <header className="topbar"><a className="brand" href="#" onClick={()=>setAdmin(false)}><span className="brandmark">M</span><span>{data.storeName}<small>Productos para tu día a día</small></span></a><div className="search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar productos..."/></div><div className="actions"><button className="iconbtn" onClick={()=>setCartOpen(true)}><ShoppingCart/><b>{cart.reduce((s,l)=>s+l.quantity,0)}</b></button><button className="iconbtn" onClick={()=>setAdmin(v=>!v)} aria-label="Administración"><Menu/></button></div></header>
    {!admin?<><section className="hero"><div><span className="eyebrow">COMPRA FÁCIL · RESERVA SEGURA</span><h1>Todo lo que necesitas,<br/><em>más cerca de tu hogar.</em></h1><p>Reserva tus productos y paga en efectivo al recibir.</p><button className="primary" onClick={()=>document.getElementById("catalogo")?.scrollIntoView({behavior:"smooth"})}>Ver productos →</button></div><div className="hero-art"><div className="bag">🛍️</div><div className="float f1">🥑</div><div className="float f2">🥤</div><div className="float f3">🧼</div></div></section>
    <main id="catalogo" className="catalog"><div className="section-head"><div><span className="eyebrow">NUESTRO CATÁLOGO</span><h2>Compra tus favoritos</h2></div><span className="muted">{visible.length} productos</span></div><nav className="categories">{["Todos",...cats].map(c=><button key={c} className={category===c?"selected":""} onClick={()=>setCategory(c)}>{c}</button>)}</nav>{message&&<div className="notice">{message}</div>}<div className="products">{visible.map(p=><article className="product" key={p.id}><div className="product-image">{p.image_url?<img src={p.image_url} alt={p.name}/>:<span>📦</span>}{p.stock===0&&<label>Agotado</label>}</div><div className="product-info"><small>{p.category}</small><h3>{p.name}</h3><p>{p.description}</p><div className="product-bottom"><strong>{money(p.price)}</strong><button disabled={p.stock<1} onClick={()=>add(p)}><Plus size={18}/></button></div></div></article>)}</div></main></>:<main className="admin"><div className="section-head"><div><span className="eyebrow">PANEL DE CONTROL</span><h2>Administración</h2></div><button className="secondary" onClick={()=>setAdmin(false)}>Volver a la tienda</button></div><div className="warning">Este panel guarda los datos en este navegador. Todavía no tiene acceso seguro ni sincronización entre dispositivos.</div><nav className="categories">{tabs.map(t=><button key={t} className={tab===t?"selected":""} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    {tab==="Resumen"&&<div className="admin-grid"><div className="admin-card"><Package/><h3>Productos</h3><p>{products.length} registrados</p></div><div className="admin-card"><ClipboardList/><h3>Reservas</h3><p>{data.orders.length} pedidos</p></div><div className="admin-card"><Truck/><h3>Repartidores</h3><p>{data.drivers.length} registrados</p></div></div>}
    {tab==="Productos"&&<><h3>{editing?"Editar producto":"Añadir producto"}</h3><div className="admin-form">{<><label className="field">Nombre<input value={productForm.name} onChange={e=>setProductForm({...productForm,name:e.target.value})}/></label><label className="field">Categoría<select value={productForm.category} onChange={e=>setProductForm({...productForm,category:e.target.value})}>{cats.map(c=><option key={c}>{c}</option>)}</select></label><label className="field">Descripción<input value={productForm.description} onChange={e=>setProductForm({...productForm,description:e.target.value})}/></label><label className="field">Precio<input type="number" value={productForm.price} onChange={e=>setProductForm({...productForm,price:Number(e.target.value)})}/></label><label className="field">Costo<input type="number" value={productForm.cost} onChange={e=>setProductForm({...productForm,cost:Number(e.target.value)})}/></label><label className="field">Existencias<input type="number" value={productForm.stock} onChange={e=>setProductForm({...productForm,stock:Number(e.target.value)})}/></label><label className="field">Enlace de fotografía<input value={productForm.image_url} onChange={e=>setProductForm({...productForm,image_url:e.target.value})} placeholder="https://..."/></label><label className="field">Visible<select value={String(productForm.active)} onChange={e=>setProductForm({...productForm,active:e.target.value==="true"})}><option value="true">Sí</option><option value="false">No</option></select></label></>}</div><button className="primary" onClick={saveProduct}>Guardar producto</button>{products.map(p=><div className="order-row" key={p.id}><b>{p.name}</b><span>{p.stock} unidades</span><strong>{money(p.price)}</strong><button className="secondary" onClick={()=>{const {id,...rest}=p;setProductForm(rest);setEditing(id);}}>Editar</button><button className="secondary" onClick={()=>updateProduct(p.id,{active:!p.active})}>{p.active?"Ocultar":"Mostrar"}</button></div>)}</>}
    {tab==="Inventario"&&<>{products.map(p=><div className="order-row" key={p.id}><b>{p.name}</b><strong>{p.stock} unidades</strong><button className="secondary" onClick={()=>updateProduct(p.id,{stock:p.stock+1})}>+1 entrada</button><button className="secondary" onClick={()=>updateProduct(p.id,{stock:Math.max(0,p.stock-1)})}>-1 salida</button></div>)}</>}
    {tab==="Reservas"&&data.orders.map(o=><article className="admin-card" key={o.id}><b>{o.id} · {o.customer}</b><p>{o.phone} · {o.address}, {o.locality}</p><p>{o.items.map(i=>`${i.quantity} x ${i.name}`).join(", ")}</p><strong>{money(o.total)}</strong><label className="field">Estado<select value={o.status} onChange={e=>setData(d=>({...d,orders:d.orders.map(x=>x.id===o.id?{...x,status:e.target.value}:x)}))}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label></article>)}
    {tab==="Repartidores"&&<><div className="admin-form"><label className="field">Nombre<input value={driverForm.name} onChange={e=>setDriverForm({...driverForm,name:e.target.value})}/></label><label className="field">Teléfono<input value={driverForm.phone} onChange={e=>setDriverForm({...driverForm,phone:e.target.value})}/></label></div><button className="primary" onClick={()=>{if(driverForm.name.trim())setData(d=>({...d,drivers:[...d.drivers,{...driverForm,id:crypto.randomUUID()}]}));setDriverForm({name:"",phone:""});}}>Añadir repartidor</button>{data.drivers.map(d=><div className="order-row" key={d.id}><b>{d.name}</b><span>{d.phone}</span></div>)}</>}
    {tab==="Efectivo"&&data.orders.filter(o=>o.driver).map(o=><div className="admin-card" key={o.id}><b>{o.id} · {o.customer}</b><p>Total esperado: {money(o.total)}</p><label className="field">Efectivo recibido<input type="number" value={o.cashReceived??""} onChange={e=>setData(d=>({...d,orders:d.orders.map(x=>x.id===o.id?{...x,cashReceived:e.target.value===""?null:Number(e.target.value)}:x)}))}/></label></div>)}
    {tab==="Configuración"&&<><div className="admin-form"><label className="field">Nombre de tienda<input value={settingsForm.storeName} onChange={e=>setSettingsForm({...settingsForm,storeName:e.target.value})}/></label><label className="field">WhatsApp con código de país<input value={settingsForm.whatsapp} onChange={e=>setSettingsForm({...settingsForm,whatsapp:e.target.value})}/></label><label className="field">Costo de entrega<input type="number" value={settingsForm.shipping} onChange={e=>setSettingsForm({...settingsForm,shipping:Number(e.target.value)})}/></label></div><button className="primary" onClick={()=>setData(d=>({...d,...settingsForm}))}>Guardar configuración</button></>}
    </main>}
    <footer><b>{data.storeName}</b><span>Reservas sin pago online · Efectivo al recibir</span></footer>
    {cartOpen&&<div className="scrim" onClick={()=>setCartOpen(false)}><aside className="drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><h2>Tu carrito</h2><button className="iconbtn" onClick={()=>setCartOpen(false)}><X/></button></div>{lines.map(l=><div className="cart-line" key={l.productId}><div><b>{l.product.name}</b><small>{money(l.product.price)} c/u</small></div><div className="qty"><button onClick={()=>setCart(old=>old.map(x=>x.productId===l.productId?{...x,quantity:Math.max(0,x.quantity-1)}:x).filter(x=>x.quantity>0))}><Minus size={14}/></button><b>{l.quantity}</b><button onClick={()=>add(l.product)}><Plus size={14}/></button><button onClick={()=>setCart(old=>old.filter(x=>x.productId!==l.productId))}><Trash2 size={14}/></button></div></div>)}<div className="drawer-total"><span>Total</span><b>{money(total)}</b></div><button className="primary full" disabled={!lines.length} onClick={()=>setCheckout(true)}>Continuar con la reserva</button></aside></div>}
    {checkout&&<div className="modal-wrap"><div className="modal"><div className="drawer-head"><h2>Datos de entrega</h2><button className="iconbtn" onClick={()=>setCheckout(false)}><X/></button></div>{([["name","Nombre y apellidos"],["phone","Teléfono"],["address","Dirección completa"],["locality","Localidad / municipio"],["references","Referencias (opcional)"]] as const).map(([key,label])=><label className="field" key={key}>{label}<input value={customer[key]} onChange={e=>setCustomer({...customer,[key]:e.target.value})}/></label>)}<p>Total: <b>{money(total)}</b></p><button className="primary full" onClick={placeOrder}>Confirmar reserva · efectivo al recibir</button></div></div>}
  </div>;
}


