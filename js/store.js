// Shared state + simulated real-time event bus (stands in for Socket.io in the demo)
const Store = {
  state:null, listeners:[],
  KEY:'quickbite_v1',
  init(){
    try{ this.state = JSON.parse(localStorage.getItem(this.KEY)); }catch(e){ this.state=null; }
    if(!this.state || !this.state.restaurants){
      this.state = {
        restaurants: RESTAURANTS, riders: RIDERS, orders: SEED_ORDERS,
        promos: PROMOS, cart:null, session:null,
        riderOffers:{}, audit:[], addresses:JSON.parse(JSON.stringify(ADDRESSES)), ratings:[],
        settlements:[]
      };
      this.save();
    }
    // migrate older saved states so new fields always exist
    if(!this.state.addresses) this.state.addresses=JSON.parse(JSON.stringify(ADDRESSES));
    if(!this.state.ratings) this.state.ratings=[];
    if(!this.state.settlements) this.state.settlements=[];
    // restaurant-level ops fields (owner open/close, prep time, offered modifiers)
    this.state.restaurants.forEach(r=>{
      if(r.prepMinutes===undefined) r.prepMinutes=15;
      if(r.closed===undefined) r.closed=false;
      if(r.addons===undefined) r.addons=ADDONS.map(a=>a.id);
    });
  },
  save(){ try{ localStorage.setItem(this.KEY, JSON.stringify(this.state)); }catch(e){} },
  on(fn){ this.listeners.push(fn); },
  emit(type,payload){ this.listeners.forEach(f=>{ try{f(type,payload);}catch(e){} }); this.save(); },
  restaurant(id){ return this.state.restaurants.find(r=>r.id===id); },
  rider(id){ return this.state.riders.find(r=>r.id===id); },
  order(id){ return this.state.orders.find(o=>o.id===id); },
  fmt(n){ return 'Rs ' + Number(n).toLocaleString('en-PK'); },
  log(action,detail){ this.state.audit.unshift({t:Date.now(),action,detail}); this.state.audit=this.state.audit.slice(0,50); },

  // ---- addresses ----
  addAddress(label,text){
    const a={id:'a'+Date.now(),label:label||'Other',text};
    this.state.addresses.push(a); this.emit('addresses'); return a;
  },

  // ---- restaurant ops (owner side) ----
  setOpen(restId,open){
    const r=this.restaurant(restId); if(!r) return;
    r.closed=!open; this.log('store_'+(open?'opened':'closed'),restId);
    this.emit('store');
  },
  setPrep(restId,min){
    const r=this.restaurant(restId); if(!r) return;
    r.prepMinutes=Math.max(5,Math.min(120,Math.round(+min||15)));
    this.log('prep_time_set',restId+' → '+r.prepMinutes+'m'); this.emit('store');
  },
  addCategory(restId,name){
    const r=this.restaurant(restId); if(!r||!name.trim()) return false;
    r.menu[name.trim()]=[]; this.log('category_added',name.trim()); this.emit('menu'); return true;
  },
  addMenuItem(restId,cat,data){
    const r=this.restaurant(restId);
    if(!r||!r.menu[cat]||!data.name.trim()||!(+data.price>0)) return false;
    const id=restId+'i'+Date.now();
    r.menu[cat].push({id,name:data.name.trim(),price:Math.round(+data.price),emoji:data.emoji||'🍽️',
      tag:data.tag||null,available:true});
    this.log('item_added',data.name); this.emit('menu'); return true;
  },
  updateMenuItem(restId,itemId,fields){
    const r=this.restaurant(restId); if(!r) return false;
    const it=Object.values(r.menu).flat().find(i=>i.id===itemId); if(!it) return false;
    if(fields.name&&fields.name.trim()) it.name=fields.name.trim();
    if(+fields.price>0) it.price=Math.round(+fields.price);
    if(fields.emoji) it.emoji=fields.emoji;
    if(fields.tag!==undefined) it.tag=fields.tag||null;
    this.log('item_updated',it.name); this.emit('menu'); return true;
  },
  toggleItemAvail(restId,itemId){
    const r=this.restaurant(restId); if(!r) return;
    Object.values(r.menu).flat().forEach(i=>{ if(i.id===itemId) i.available=!i.available; });
    this.log('item_toggled',itemId); this.emit('menu');
  },
  toggleAddon(restId,addonId){
    const r=this.restaurant(restId); if(!r) return;
    const i=r.addons.indexOf(addonId);
    if(i>=0) r.addons.splice(i,1); else r.addons.push(addonId);
    this.log('modifier_toggled',addonId); this.emit('menu');
  },

  // ---- cart (customisation-aware: each variant is its own line) ----
  addToCart(restId,item,opts){
    opts=opts||{};
    const addons=opts.addons||[];
    const addSum=addons.reduce((s,a)=>s+a.price,0);
    const key=item.id+'|'+(opts.spice||'')+'|'+addons.map(a=>a.id).join(',')+'|'+(opts.note||'');
    const c=this.state.cart;
    if(c && c.restId!==restId){ return false; }
    if(!c) this.state.cart={restId,items:[],promo:null};
    const ex=c.items.find(i=>i.key===key);
    if(ex) ex.qty++;
    else c.items.push({key,id:item.id,name:item.name,emoji:item.emoji,
      unit:item.price+addSum,qty:1,spice:opts.spice||null,
      addons:addons.map(a=>a.name),note:opts.note||''});
    this.emit('cart');
    return true;
  },
  setQty(key,d){
    const c=this.state.cart; if(!c) return;
    const it=c.items.find(i=>i.key===key); if(!it) return;
    it.qty+=d; if(it.qty<=0) c.items=c.items.filter(i=>i.key!==key);
    if(!c.items.length) this.state.cart=null;
    this.emit('cart');
  },
  applyPromo(code){
    code=(code||'').toUpperCase().trim();
    if(!this.state.promos[code]) return {ok:false,msg:'Invalid promo code'};
    this.state.cart.promo=code; this.emit('cart'); return {ok:true};
  },
  totals(){
    const c=this.state.cart; if(!c) return null;
    const rest=this.restaurant(c.restId);
    const subtotal=c.items.reduce((s,i)=>s+i.unit*i.qty,0);
    const disc=c.promo? Math.min(Math.round(subtotal*this.state.promos[c.promo].pct/100),300):0;
    const fee=rest.deliveryFee, tax=Math.round((subtotal-disc)*0.05);
    return {subtotal,disc,fee,tax,total:subtotal-disc+fee+tax};
  },

  // ---- order state machine (server-enforced in production) ----
  FLOW:{placed:['accepted','rejected'],accepted:['preparing'],preparing:['ready'],ready:['assigned'],assigned:['picked_up'],picked_up:['delivered']},
  canTransition(o,to){ return (this.FLOW[o.status]||[]).includes(to); },
  placeOrder(payload){
    const id='QB-'+Math.floor(1000+Math.random()*9000);
    const items=JSON.parse(JSON.stringify(this.state.cart.items))
      .map(i=>({name:i.name,qty:i.qty,price:i.unit,emoji:i.emoji,spice:i.spice,addons:i.addons,note:i.note}));
    const o={id,restaurantId:payload.restId,customer:payload.customer,address:payload.address,
      items,...payload.totals,
      payment:payload.payment,sched:payload.sched||'ASAP',instructions:payload.instructions||'',
      // simulated haversine distance (km) — real backend computes it from pinned coordinates
      distanceKm:+(2.2+Math.random()*4).toFixed(1),
      status:'placed',riderId:null,createdAt:Date.now(),
      otp:String(Math.floor(1000+Math.random()*9999)),events:[['placed',Date.now()]]};
    this.state.orders.unshift(o);
    this.state.cart=null;
    this.log('order_placed',id);
    this.emit('order:new',o);
    return o;
  },
  transition(orderId,to,extra){
    const o=this.order(orderId); if(!o||!this.canTransition(o,to)) return false;
    o.status=to; o.events.push([to,Date.now()]);
    Object.assign(o,extra||{});
    this.log('order_'+to,orderId);
    if(to==='ready') this.state.riderOffers[orderId]={offeredAt:Date.now(),payout:150+Math.round(Math.random()*120)};
    if(to==='delivered'&&o.riderId){ const r=this.rider(o.riderId); if(r) r.earnings+=o.riderPayout||180; }
    this.emit('order:update',o);
    return true;
  },
  acceptOffer(orderId,riderId){
    const off=this.state.riderOffers[orderId]; if(!off) return false;
    delete this.state.riderOffers[orderId];
    return this.transition(orderId,'assigned',{riderId,riderPayout:off.payout});
  },
  // dual rating (restaurant + rider) stored per order; tip goes to the rider's wallet
  addRating(orderId,restStars,riderStars,tip){
    this.state.ratings.push({orderId,restStars,riderStars,tip:tip||0,at:Date.now()});
    const o=this.order(orderId);
    if(tip&&o&&o.riderId){ const r=this.rider(o.riderId); if(r) r.earnings+=tip; }
    this.log('order_rated',orderId+(tip?' (tip '+tip+')':'')); this.emit('ratings');
  },
  ratingFor(orderId){ return this.state.ratings.find(r=>r.orderId===orderId)||null; },

  // ---- rider wallet: COD cash-in-hand settlement ----
  // delivered COD orders for a rider that haven't been handed over yet
  cashInHand(riderId){
    return this.state.orders.filter(o=>o.riderId===riderId&&o.status==='delivered'
      &&o.payment==='COD'&&!o.settled);
  },
  settleCash(riderId){
    const open=this.cashInHand(riderId); if(!open.length) return null;
    const amount=open.reduce((s,o)=>s+o.total,0);
    open.forEach(o=>{ o.settled=true; });
    const rec={id:'ST-'+Date.now().toString().slice(-5),riderId,amount,orders:open.map(o=>o.id),at:Date.now()};
    this.state.settlements.unshift(rec);
    this.log('cash_settled',riderId+' · '+amount);
    this.emit('settlement');
    return rec;
  },
  // demo seed events carry minute offsets -> timestamps
  normaliseEvents(){
    this.state.orders.forEach(o=>{ o.events=o.events.map(e=>Array.isArray(e)&&typeof e[1]==='number'&&e[1]<3600000?[e[0],Date.now()+e[1]*60000]:e); });
  }
};