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
        riderOffers:{}, audit:[]
      };
      this.save();
    }
  },
  save(){ try{ localStorage.setItem(this.KEY, JSON.stringify(this.state)); }catch(e){} },
  on(fn){ this.listeners.push(fn); },
  emit(type,payload){ this.listeners.forEach(f=>{ try{f(type,payload);}catch(e){} }); this.save(); },
  restaurant(id){ return this.state.restaurants.find(r=>r.id===id); },
  rider(id){ return this.state.riders.find(r=>r.id===id); },
  order(id){ return this.state.orders.find(o=>o.id===id); },
  fmt(n){ return 'Rs ' + Number(n).toLocaleString('en-PK'); },
  log(action,detail){ this.state.audit.unshift({t:Date.now(),action,detail}); this.state.audit=this.state.audit.slice(0,50); },

  // ---- cart ----
  addToCart(restId,item){
    const c=this.state.cart;
    if(c && c.restId!==restId){ return false; }
    if(!c) this.state.cart={restId,items:[],promo:null};
    const ex=c.items.find(i=>i.id===item.id);
    if(ex) ex.qty++; else c.items.push({id:item.id,name:item.name,price:item.price,emoji:item.emoji,qty:1});
    this.emit('cart');
    return true;
  },
  setQty(id,d){
    const c=this.state.cart; if(!c) return;
    const it=c.items.find(i=>i.id===id); if(!it) return;
    it.qty+=d; if(it.qty<=0) c.items=c.items.filter(i=>i.id!==id);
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
    const subtotal=c.items.reduce((s,i)=>s+i.price*i.qty,0);
    const disc=c.promo? Math.min(Math.round(subtotal*this.state.promos[c.promo].pct/100),300):0;
    const fee=rest.deliveryFee, tax=Math.round((subtotal-disc)*0.05);
    return {subtotal,disc,fee,tax,total:subtotal-disc+fee+tax};
  },

  // ---- order state machine (server-enforced in production) ----
  FLOW:{placed:['accepted','rejected'],accepted:['preparing'],preparing:['ready'],ready:['assigned'],assigned:['picked_up'],picked_up:['delivered']},
  canTransition(o,to){ return (this.FLOW[o.status]||[]).includes(to); },
  placeOrder(payload){
    const id='QB-'+Math.floor(1000+Math.random()*9000);
    const o={id,restaurantId:payload.restId,customer:payload.customer,address:payload.address,
      items:JSON.parse(JSON.stringify(this.state.cart.items)),...payload.totals,
      payment:payload.payment,status:'placed',riderId:null,createdAt:Date.now(),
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
  // demo seed events carry minute offsets -> timestamps
  normaliseEvents(){
    this.state.orders.forEach(o=>{ o.events=o.events.map(e=>Array.isArray(e)&&typeof e[1]==='number'&&e[1]<3600000?[e[0],Date.now()+e[1]*60000]:e); });
  }
};