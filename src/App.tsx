import { useEffect, useMemo, useState } from "react";
import { ShoppingCart, Search, Plus, Minus, Trash2, Menu, X, ShieldCheck, Package, Truck, ClipboardList } from "lucide-react";
import { supabase, supabaseConfigured } from "./lib/supabase";

type Product = { id:string; name:string; category:string; description:string; price:number; stock:number; image_url:string|null; active:boolean; featured:boolean };
type CartLine = { product:Product; quantity:number };
type OrderForm = { customer_name:string; phone:string; address:string; locality:string; references:string };

const categories = ["Todos","Alimentos","Bebidas","Aseo personal","Productos de limpieza","Productos para el hogar","Otros productos"];
const demo:Product[] = [
 {id:"d1",name:"Arroz",category:"Alimentos",description:"Arroz para el consumo diario.",price:2.49,stock:25,image_url:null,active:true,featured:true},
 {id:"d2",name:"Agua",category:"Bebidas",description:"Agua embotellada.",price:1.00,stock:40,image_url:null,active:true,featured:true},
 {id:"d3",name:"Jabón de baño",category:"Aseo personal",description:"Jabón para uso diario.",price:1.75,stock:18,image_url:null,active:true,featured:false},
 {id:"d4",name:"Detergente",category:"Productos de limpieza",description:"Detergente para la ropa.",price:4.50,stock:12,image_url:null,active:true,featured:false},
 {id:"d5",name:"Papel toalla",category:"Productos para el hogar",description:"Paquete de papel toalla.",price:3.25,stock:14,image_url:null,active:true,featured:false},
 {id:"d6",name:"Galletas",category:"Alimentos",description:"Galletas para compartir.",price:2.00,stock:20,image_url:null,active:true,featured:false}
];

export default function App() {
 const [products,setProducts] = useState<Product[]>(demo);
 const [category,setCategory] = useState("Todos");
 const [search,setSearch] = useState("");
 const [cart,setCart] = useState<CartLine[]>([]);
 const [cartOpen,setCartOpen] = useState(false);
 const [checkout,setCheckout] = useState(false);
 const [notice,setNotice] = useState("");
 const [form,setForm] = useState<OrderForm>({customer_name:"",phone:"",address:"",locality:"",references:""});
 const [admin,setAdmin] = useState(false);
 const [orders,setOrders] = useState<any[]>([]);
 const [busy,setBusy] = useState(false);
 const total = cart.reduce((s,l)=>s+l.product.price*l.quantity,0);
 const filtered = useMemo(()=>products.filter(p=>p.active && (category==="Todos"||p.category===category) && (p.name+" "+p.description).toLowerCase().includes(search.toLowerCase())),[products,category,search]);

 useEffect(()=>{ if(!supabase) return; void loadProducts(); },[]);
 async function loadProducts(){
   if(!supabase) return;
   const {data,error}=await supabase.from("products").select("id,name,category,description,price,stock,image_url,active,featured").eq("active",true).order("created_at",{ascending:false});
   if(!error && data?.length) setProducts(data as Product[]);
 }
 function add(product:Product){
   if(product.stock<1){setNotice("Este producto está agotado.");return;}
   setCart(old=>{const found=old.find(x=>x.product.id===product.id);return found?old.map(x=>x.product.id===product.id?{...x,quantity:Math.min(x.quantity+1,product.stock)}:x):[...old,{product,quantity:1}]});
   setNotice("");
 }
 function change(id:string,delta:number){setCart(old=>old.map(l=>l.product.id===id?{...l,quantity:Math.max(0,Math.min(l.product.stock,l.quantity+delta))}:l).filter(l=>l.quantity>0));}
 async function placeOrder(){
   if(!form.customer_name.trim()||!form.phone.trim()||!form.address.trim()||!form.locality.trim()){setNotice("Completa nombre, teléfono, dirección y localidad.");return;}
   setBusy(true);
   const payload={customer_name:form.customer_name,phone:form.phone,address:form.address,locality:form.locality,references:form.references,subtotal:total,total,status:"Nuevo",payment_method:"Efectivo al recibir",items:cart.map(l=>({product_id:l.product.id,name:l.product.name,quantity:l.quantity,unit_price:l.product.price}))};
   if(supabase){
     const {error}=await supabase.from("orders").insert(payload);
     if(error){setNotice("No se pudo guardar la reserva: "+error.message);setBusy(false);return;}
   } else {
     const saved=JSON.parse(localStorage.getItem("mi-tienda-orders")||"[]"); saved.unshift({...payload,id:crypto.randomUUID(),created_at:new Date().toISOString()});localStorage.setItem("mi-tienda-orders",JSON.stringify(saved));
   }
   const lines=cart.map(l=>`${l.quantity} x ${l.product.name} — $${(l.quantity*l.product.price).toFixed(2)}`).join("\n");
   const msg=`Hola, deseo confirmar esta reserva:\n${lines}\nTotal: $${total.toFixed(2)}\nNombre: ${form.customer_name}\nTeléfono: ${form.phone}\nDirección: ${form.address}, ${form.locality}\nReferencias: ${form.references||"Ninguna"}\nPago: efectivo al recibir.`;
   setNotice("¡Reserva registrada! Puedes enviar el detalle por WhatsApp.");
   setCart([]);setCheckout(false);setCartOpen(false);setBusy(false);
   window.open("https://wa.me/?text="+encodeURIComponent(msg),"_blank");
 }
 async function loadOrders(){
   if(!supabase){setOrders(JSON.parse(localStorage.getItem("mi-tienda-orders")||"[]"));return;}
   const {data,error}=await supabase.from("orders").select("*").order("created_at",{ascending:false}).limit(100);
   if(error){setNotice("No se pudieron cargar los pedidos: "+error.message);return;}setOrders(data||[]);
 }
 return <div className="app">
  <header className="topbar"><a className="brand" href="#"><span className="brandmark">M</span><span>Mi tienda<small>Productos para tu día a día</small></span></a><div className="search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar productos..."/></div><div className="actions"><button className="iconbtn" onClick={()=>setCartOpen(true)} aria-label="Abrir carrito"><ShoppingCart/><b>{cart.reduce((s,l)=>s+l.quantity,0)}</b></button><button className="iconbtn admin-toggle" onClick={()=>{setAdmin(!admin);if(!admin)void loadOrders();}} aria-label="Administración"><Menu/></button></div></header>
  {!admin?<><section className="hero"><div><span className="eyebrow">COMPRA FÁCIL · RESERVA SEGURA</span><h1>Todo lo que necesitas,<br/><em>más cerca de tu hogar.</em></h1><p>Explora nuestros productos y reserva. Pagas en efectivo cuando recibas tu pedido.</p><button className="primary" onClick={()=>document.getElementById("catalogo")?.scrollIntoView({behavior:"smooth"})}>Ver productos <span>→</span></button></div><div className="hero-art"><div className="bag">🛍️</div><div className="float f1">🥑</div><div className="float f2">🥤</div><div className="float f3">🧼</div></div></section>
  <main id="catalogo" className="catalog"><div className="section-head"><div><span className="eyebrow">NUESTRO CATÁLOGO</span><h2>Compra tus favoritos</h2></div><span className="muted">{filtered.length} productos</span></div><nav className="categories">{categories.map(c=><button key={c} className={category===c?"selected":""} onClick={()=>setCategory(c)}>{c}</button>)}</nav>
  {notice&&<div className="notice">{notice}</div>}<div className="products">{filtered.map(p=><article className="product" key={p.id}><div className="product-image">{p.image_url?<img src={p.image_url} alt={p.name}/>:<span>🛒</span>}{p.stock===0&&<label>Agotado</label>}</div><div className="product-info"><small>{p.category}</small><h3>{p.name}</h3><p>{p.description}</p><div className="product-bottom"><strong>${p.price.toFixed(2)}</strong><button onClick={()=>add(p)} disabled={p.stock<1} aria-label={`Añadir ${p.name}`}><Plus size={18}/></button></div></div></article>)}</div>
  </main></>:<main className="admin"><div className="section-head"><div><span className="eyebrow">PANEL DE CONTROL</span><h2>Administración</h2></div><button className="secondary" onClick={()=>setAdmin(false)}>Volver a la tienda</button></div><div className="warning"><ShieldCheck size={20}/> {supabaseConfigured?"Conexión Supabase configurada. Protege esta sección con autenticación antes de producción.":"Modo de vista previa: conecta Supabase para sincronizar datos entre dispositivos."}</div><div className="admin-grid"><div className="admin-card"><Package/><h3>Productos e inventario</h3><p>{products.length} productos cargados en esta vista.</p></div><div className="admin-card"><ClipboardList/><h3>Reservas</h3><p>{orders.length} reservas encontradas.</p></div><div className="admin-card"><Truck/><h3>Repartos</h3><p>La asignación de repartidores requiere cuentas y permisos configurados.</p></div></div><h3>Últimas reservas</h3>{orders.length?orders.map((o,i)=><div className="order-row" key={o.id||i}><b>{o.customer_name}</b><span>{o.phone}</span><span>{o.status}</span><strong>${Number(o.total||0).toFixed(2)}</strong></div>):<p className="muted">Todavía no hay reservas guardadas.</p>}</main>}
  <footer><b>Mi tienda online</b><span>Reservas sin pago online · Efectivo al recibir</span></footer>
  {cartOpen&&<div className="scrim" onClick={()=>setCartOpen(false)}><aside className="drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><h2>Tu carrito</h2><button className="iconbtn" onClick={()=>setCartOpen(false)}><X/></button></div>{cart.length?cart.map(l=><div className="cart-line" key={l.product.id}><div><b>{l.product.name}</b><small>${l.product.price.toFixed(2)} c/u</small></div><div className="qty"><button onClick={()=>change(l.product.id,-1)}><Minus size={14}/></button><b>{l.quantity}</b><button onClick={()=>change(l.product.id,1)}><Plus size={14}/></button><button onClick={()=>setCart(old=>old.filter(x=>x.product.id!==l.product.id))}><Trash2 size={15}/></button></div></div>):<p className="muted">Tu carrito está vacío.</p>}<div className="drawer-total"><span>Total</span><b>${total.toFixed(2)}</b></div><button className="primary full" disabled={!cart.length} onClick={()=>setCheckout(true)}>Continuar con la reserva</button></aside></div>}
  {checkout&&<div className="modal-wrap"><div className="modal"><div className="drawer-head"><h2>Datos de entrega</h2><button className="iconbtn" onClick={()=>setCheckout(false)}><X/></button></div><p className="muted">Pagarás en efectivo al recibir tu pedido.</p>{([["customer_name","Nombre y apellidos"],["phone","Teléfono"],["address","Dirección completa"],["locality","Localidad / municipio"],["references","Referencias e instrucciones (opcional)"]] as const).map(([key,label])=><label className="field" key={key}>{label}<input value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}<div className="drawer-total"><span>Total de la reserva</span><b>${total.toFixed(2)}</b></div><button className="primary full" onClick={()=>void placeOrder()} disabled={busy}>{busy?"Guardando...":"Confirmar reserva"}</button>{notice&&<p className="notice">{notice}</p>}</div></div>}
 </div>;
}

