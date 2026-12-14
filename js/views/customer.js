// Customer app view
const CustomerView = {
  filter:'All', activeRest:null, cartOpen:false, trackingId:null, checkout:false,
  cities:['All','Karachi','Lahore','Islamabad'], city:'All', search:'',
  ratingMin:0, tagFilter:'All', detail:null, addAddr:false, chatOpen:false, chatMsgs:[],
  tmpRating:{rest:5,rider:5},
  cuisines(){ const s=new Set(Store.state.restaurants.map(r=>r.cuisine)); return ['All',...[...s].map(c=>c[0].toUpperCase()+c.slice(1))]; },
  tags(){ const s=new Set(); Store.state.restaurants.forEach(r=>Object.values(r.menu).flat().forEach(i=>{ if(i.tag) s.add(i.tag); })); return ['All',...s]; },
  allItems(){ return Store.state.restaurants.filter(r=>r.status==='Open'&&!r.closed).flatMap(r=>Object.values(r.menu).flat().map(i=>({r,i}))); },
  list(){
    return Store.state.restaurants.filter(r=>r.status==='Open'&&!r.closed)
      .filter(r=>this.city==='All'||r.city===this.city)
      .filter(r=>!this.ratingMin||r.rating>=this.ratingMin)
      .filter(r=>!this.search||r.name.toLowerCase().includes(this.search.toLowerCase()))
      // admin-featured restaurants surface first on the home screen
      .sort((a,b)=>(b.featured?1:0)-(a.featured?1:0));
  },
  dishResults(){
    if(!this.search||this.search.length<2) return [];
    const q=this.search.toLowerCase();
    return this.allItems().filter(({r,i})=>i.name.toLowerCase().includes(q))
      .filter(({r})=>this.city==='All'||r.city===this.city);
  },
  cartCount(){ const c=Store.state.cart; return c?c.items.reduce((s,i)=>s+i.qty,0):0; },
  // star row built from the Lucide star icon (replaces the old text-star repeat)
  stars(n){
    return `<span class="rating-ic" role="img" aria-label="${n} out of 5 stars">${
      [1,2,3,4,5].map(i=>`<i data-lucide="star"${i<=n?' style="fill:currentColor"':''}></i>`).join('')}</span>`;
  },

  render(){
    let base;
    if(this.trackingId) base=this.renderTracking();
    else if(this.checkout) base=this.renderCheckout();
    else if(this.activeRest) base=this.renderMenu();
    else base=this.renderHome();
    if(this.detail) base+=this.renderDetail();
    if(this.cartOpen) base+=this.renderCartDrawer();
    if(this.chatOpen) base+=this.renderChat();
    return base;
  },

  guestBanner(){
    if(!App.guest) return '';
    return `<div class="card row" style="margin-bottom:16px;border-color:var(--accent)">
      <span style="flex:1;display:flex;gap:8px;align-items:center"><i data-lucide="eye"></i> You're browsing as a <strong>&nbsp;guest</strong>. Log in to place orders.</span>
      <button class="btn btn-primary btn-sm" onclick="App.guest=false;App.go('login')">Log in</button></div>`;
  },

  renderHome(){
    const open=this.list(), dishes=this.dishResults();
    return `
    <div class="wrap page">
      <h1 style="font-size:clamp(1.6rem,3.5vw,2.2rem);letter-spacing:-.02em">Hungry, ${App.guest?'Guest':'Ayesha'}?</h1>
      <p class="muted" style="margin:6px 0 18px">Delivering across Karachi, Lahore & Islamabad in 30 minutes on average.</p>
      ${this.guestBanner()}
      <div class="field"><label for="q">Search restaurants & dishes</label>
        <input id="q" type="search" placeholder="Try “biryani”, “zinger”, “karahi”…" value="${this.search}" oninput="QuickBite.searchInput(this.value)"></div>
      <div class="chips" role="tablist" aria-label="City filter">
        ${this.cities.map(c=>`<button class="chip" aria-pressed="${this.city===c}" onclick="CustomerView.city='${c}';App.renderContent()">${c}</button>`).join('')}
      </div>
      <div class="chips" aria-label="Filters">
        <button class="chip" aria-pressed="${this.ratingMin===4.5}" onclick="CustomerView.ratingMin=this.ratingMin?0:4.5;App.renderContent()"><i data-lucide="star"></i> 4.5+</button>
        ${this.tags().map(t=>`<button class="chip" aria-pressed="${this.tagFilter===t}" onclick="CustomerView.tagFilter='${t}';App.renderContent()">${t==='All'?'All tags':t}</button>`).join('')}
      </div>
      ${dishes.length?`<div class="section-t"><h2>Dishes matching “${this.search}”</h2><span class="badge info">${dishes.length} found</span></div>
        ${dishes.map(({r,i})=>this.dishRow(r,i)).join('')}`:''}
      <div class="section-t"><h2>Nearby restaurants</h2><span class="badge info">${open.length} open now</span></div>
      ${open.length? `<div class="grid-rest">${open.map((r,idx)=>`
        <button class="rest-card" onclick="CustomerView.activeRest='${r.id}';App.renderContent()" aria-label="Open ${r.name}">
          <div class="rest-hero">${foodPic({img:r.cover,alt:r.name+' — '+r.cuisine+' restaurant in '+r.city,
            w:600,h:340,eager:idx<2,
            sizes:'(max-width:600px) 90vw, 320px'})}</div>
          <div class="rest-body"><h3>${r.name} ${r.featured?'<span class="badge warn"><i data-lucide="star"></i> Featured</span>':''}</h3>
            <div class="meta-row"><span class="star"><i data-lucide="star"></i> ${r.rating}</span><span>${r.eta} min</span><span>Rs ${r.deliveryFee} delivery</span><span>${r.city}</span></div>
          </div></button>`).join('')}</div>`
      : `<div class="empty card"><div class="big"><i data-lucide="search"></i></div><p>No restaurants match your filters.</p></div>`}
      ${this.cartBar()}
    </div>`;
  },

  dishRow(r,i){
    if(this.tagFilter!=='All'&&i.tag!==this.tagFilter) return '';
    return `<div class="item-row ${i.available?'':'oos'}">
      ${foodPic({img:i.image,alt:i.name+' at '+r.name,w:160,h:160,cls:'item-thumb',sizes:'80px'})}
      <div class="grow"><strong>${i.name}</strong>
        <div class="small muted">${r.name} · ${r.city} · ${r.eta} min</div>
        <div class="price">${Store.fmt(i.price)} ${i.tag?`<span class="badge info">${i.tag}</span>`:''}</div></div>
      ${i.available?`<button class="btn btn-primary btn-sm" onclick="QuickBite.openItem('${r.id}','${i.id}')">Customise +</button>`:''}
    </div>`;
  },

  renderMenu(){
    const r=Store.restaurant(this.activeRest);
    return `
    <div class="wrap page">
      <button class="btn btn-ghost btn-sm" onclick="CustomerView.activeRest=null;App.renderContent()">← All restaurants</button>
      <div class="section-t"><div><h1>${r.name}</h1><p class="muted small">${cuisineIcon(r.cuisine)} ${r.cuisine} · ${r.city} · <span class="rating-ic"><i data-lucide="star"></i> ${r.rating}</span> · ${r.eta} min</p></div></div>
      ${Object.entries(r.menu).map(([cat,items])=>`
        <h2 class="menu-cat">${items.length&&items[0].image?foodPic({img:items[0].image,alt:cat+' category dishes at '+r.name,w:80,h:80,cls:'cat-thumb',sizes:'40px'}):''}${cat}</h2>
        ${items.length?items.map(it=>`
          <div class="item-row ${it.available?'':'oos'}">
            ${foodPic({img:it.image,alt:it.name+' at '+r.name,w:160,h:160,cls:'item-thumb',sizes:'80px'})}
            <div class="grow"><strong>${it.name}</strong> ${it.tag?`<span class="badge info">${it.tag}</span>`:''}
              <div class="price">${Store.fmt(it.price)}</div>
              ${it.available?'':'<span class="badge err">Out of stock</span>'}</div>
            ${it.available?`<button class="btn btn-primary btn-sm" onclick="QuickBite.openItem('${r.id}','${it.id}')" aria-label="Customise ${it.name}">Customise +</button>`:''}
          </div>`).join(''):'<p class="small muted">No items in this category yet.</p>'}`).join('')}
      ${this.cartBar()}
    </div>`;
  },

  // ---- item customisation modal ----
  draft:{spice:'Medium',addons:[],note:''},
  syncNote(){ const el=document.getElementById('note'); if(el) this.draft.note=el.value; },
  renderDetail(){
    const {restId,itemId}=this.detail;
    const r=Store.restaurant(restId);
    const it=Object.values(r.menu).flat().find(x=>x.id===itemId);
    if(!it) return '';
    // only the add-ons this restaurant offers (managed from the partner dashboard)
    const addons=ADDONS.filter(a=>!r.addons||r.addons.includes(a.id));
    const d=this.draft;
    const price=it.price+d.addons.reduce((s,id)=>s+ADDONS.find(a=>a.id===id).price,0);
    return `
    <div class="drawer" role="dialog" aria-modal="true" aria-label="Customise ${it.name}">
      <button class="scrim" onclick="CustomerView.detail=null;App.renderContent()" aria-label="Close"></button>
      <div class="panel">
        ${foodPic({img:it.image,alt:it.name+' — '+r.name,w:800,h:450,cls:'detail-hero',eager:true,sizes:'440px'})}
        <div class="row"><div class="grow"><h2>${it.name}</h2><p class="small muted">${r.name} · ${r.eta} min</p></div>
          <button class="icon-btn" onclick="CustomerView.detail=null;App.renderContent()" aria-label="Close"><i data-lucide="x"></i></button></div>
        <h3 class="menu-cat">Spice level</h3>
        <div class="chips">${SPICE_LEVELS.map(s=>`<button class="chip" aria-pressed="${d.spice===s}"
          onclick="CustomerView.syncNote();CustomerView.draft.spice='${s}';App.renderContent()">${s}</button>`).join('')}</div>
        <h3 class="menu-cat">Add-ons</h3>
        ${addons.length?addons.map(a=>`<label class="item-row" style="cursor:pointer">
          <input type="checkbox" style="width:auto;min-height:0" ${d.addons.includes(a.id)?'checked':''}
            onchange="CustomerView.syncNote();CustomerView.toggleAddon('${a.id}');App.renderContent()">
          <div class="grow"><strong>${a.name}</strong></div><span class="price">+ ${Store.fmt(a.price)}</span></label>`).join('')
          :'<p class="small muted">This restaurant offers no add-ons.</p>'}
        <div class="field" style="margin-top:12px"><label for="note">Special instructions</label>
          <input id="note" placeholder="Less oil, no onions, pack separately…" value="${d.note}"></div>
        <div class="divider"></div>
        <div class="row" style="justify-content:space-between"><span class="muted">Unit price</span>
          <strong style="font-size:1.15rem;color:var(--primary)">${Store.fmt(price)}</strong></div>
        <button class="btn btn-primary btn-block" style="margin-top:12px"
          onclick="QuickBite.confirmAdd('${restId}','${itemId}')">Add to cart · ${Store.fmt(price)}</button>
      </div></div>`;
  },
  toggleAddon(id){
    const a=this.draft.addons;
    const i=a.indexOf(id); if(i>=0) a.splice(i,1); else a.push(id);
  },

  cartBar(){
    const c=Store.state.cart; if(!c) return '';
    const t=Store.totals();
    return `<button class="cartbar" onclick="CustomerView.cartOpen=true;App.renderContent()" aria-label="Open cart, ${this.cartCount()} items">
      <span class="badge" style="background:rgba(255,255,255,.2);border:0;color:#fff">${this.cartCount()} items</span>
      <strong style="flex:1">View cart · ${Store.fmt(t.total)}</strong><i data-lucide="chevron-right"></i></button>`;
  },

  renderCartDrawer(){
    const c=Store.state.cart; if(!c) return '';
    const r=Store.restaurant(c.restId), t=Store.totals();
    // keys are safe to embed in onclick attributes once quotes are stripped
    const safe=k=>k.replace(/['"\\]/g,'');
    return `
    <div class="drawer" role="dialog" aria-modal="true" aria-label="Cart">
      <button class="scrim" onclick="CustomerView.cartOpen=false;App.renderContent()" aria-label="Close cart"></button>
      <div class="panel">
        <div class="row"><h2 style="flex:1">Your cart</h2><button class="icon-btn" onclick="CustomerView.cartOpen=false;App.renderContent()" aria-label="Close"><i data-lucide="x"></i></button></div>
        <p class="muted small">From ${r.name} · ${r.eta} min</p><div class="divider"></div>
        ${c.items.length?c.items.map(i=>`<div class="item-row">
          ${foodPic({img:i.image,alt:i.name,w:120,h:120,cls:'item-thumb',sizes:'64px'})}
          <div class="grow"><strong>${i.name}</strong>
            <div class="small muted">${[i.spice?'Spice: '+i.spice:null,...(i.addons||[]).map(a=>'Add-on: '+a),i.note?'Note: '+i.note:null].filter(Boolean).join(' · ')||'Standard'}</div>
            <div class="price">${Store.fmt(i.unit*i.qty)}</div></div>
          <span class="qty"><button onclick="Store.setQty('${safe(i.key)}',-1)" aria-label="Decrease">−</button>${i.qty}<button onclick="Store.setQty('${safe(i.key)}',1)" aria-label="Increase">+</button></span></div>`).join('')
          :'<p class="small muted">Your cart is empty.</p>'}
        <div class="field" style="margin-top:14px"><label for="promo">Promo code</label>
          <div class="row"><input id="promo" placeholder="QUICK10" style="flex:1">
          <button class="btn btn-ghost btn-sm" onclick="const res=Store.applyPromo(document.getElementById('promo').value);QuickBite.toast(res.msg||(res.ok?'Promo applied':''),res.ok?'ok':'err');App.renderContent()">Apply</button></div></div>
        <div class="divider"></div>
        ${[['Subtotal',t.subtotal],['Discount',t.disc?'−'+t.disc:null],['Delivery fee',t.fee],['Tax (5%)',t.tax],['Total',t.total]].filter(x=>x[1]!==null)
          .map(([l,v],i,arr)=>`<div class="row" style="justify-content:space-between;${i===arr.length-1?'font-weight:700;font-size:1.05rem':''}"><span class="${i===arr.length-1?'':'muted'}">${l}</span><span>${Store.fmt(v)}</span></div>`).join('')}
        <button class="btn btn-primary btn-block" style="margin-top:16px" onclick="CustomerView.cartOpen=false;CustomerView.checkout=true;App.renderContent()">Checkout <i data-lucide="arrow-right"></i></button>
      </div></div>`;
  },

  renderCheckout(){
    const t=Store.totals(); if(!t){ this.checkout=false; return this.render(); }
    if(App.guest) return `<div class="wrap page" style="max-width:640px"><div class="empty card">
      <div class="big"><i data-lucide="lock"></i></div><h1 style="font-size:1.3rem">Log in to check out</h1>
      <p class="muted small" style="margin:8px 0 16px">Your cart is saved — it will be waiting after login.</p>
      <button class="btn btn-primary btn-block" onclick="App.guest=false;App.go('login')">Log in / Sign up</button></div></div>`;
    return `
    <div class="wrap page" style="max-width:640px">
      <button class="btn btn-ghost btn-sm" onclick="CustomerView.checkout=false;App.renderContent()">← Back</button>
      <h1 style="margin:12px 0 18px">Checkout</h1>
      <form onsubmit="QuickBite.place(event)">
        <div class="field"><label for="addr">Delivery address</label>
          <select id="addr">${Store.state.addresses.map(a=>`<option value="${a.label} — ${a.text}">${a.label} — ${a.text}</option>`).join('')}</select></div>
        ${this.addAddr?`
        <div class="card" style="margin-bottom:14px">
          <div class="field"><label for="alab">Label</label><input id="alab" placeholder="Home, Work, Gym…"></div>
          <div class="field"><label for="atxt">Full address</label><input id="atxt" placeholder="House / street / area, city"></div>
          <div class="row"><button type="button" class="btn btn-primary btn-sm" onclick="QuickBite.saveAddress()">Save address</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="CustomerView.addAddr=false;App.renderContent()">Cancel</button></div>
        </div>`:`<button type="button" class="btn btn-ghost btn-sm" style="margin:-6px 0 14px" onclick="CustomerView.addAddr=true;App.renderContent()"><i data-lucide="plus"></i> Add new address</button>`}
        <div class="field"><label for="sched">Delivery time</label>
          <select id="sched"><option>ASAP (30–40 min)</option><option>Schedule +30 min</option><option>Schedule +1 hour</option><option>Tonight 8:00 PM</option></select></div>
        <div class="field"><label for="instr">Delivery instructions (optional)</label>
          <input id="instr" placeholder="Ring the bell twice, gate code 4421"></div>
        <div class="field"><label for="pay">Payment method</label>
          <select id="pay"><option>Cash on Delivery</option><option>JazzCash</option><option>EasyPaisa</option><option>Card (Stripe test mode)</option></select></div>
        <div class="card" style="margin-bottom:16px">
          <div class="row" style="justify-content:space-between"><span class="muted">Order total</span><strong style="font-size:1.2rem;color:var(--primary)">${Store.fmt(t.total)}</strong></div>
          <p class="small muted" style="margin-top:6px"><i data-lucide="lock"></i> Secure checkout · live tracking · delivery OTP</p></div>
        <button class="btn btn-primary btn-block" type="submit">Place order · ${Store.fmt(t.total)}</button>
      </form>
    </div>`;
  },

  renderTracking(){
    const o=Store.order(this.trackingId); if(!o){ this.trackingId=null; return this.render(); }
    const steps=['placed','accepted','preparing','ready','picked_up','delivered'];
    const idx=steps.indexOf(o.status);
    const labels={placed:'Order confirmed',accepted:'Restaurant accepted',preparing:'Preparing your food',ready:'Ready for pickup',picked_up:'Rider on the way',delivered:'Delivered — enjoy!'};
    const rider=o.riderId?Store.rider(o.riderId):null;
    const rx=30+idx*12, ry=70-Math.min(idx*10,50);
    const rated=Store.ratingFor(o.id);
    return `
    <div class="wrap page" style="max-width:640px">
      <div class="row"><h1 style="flex:1">Order ${o.id}</h1><span class="badge ${o.status==='delivered'?'ok':'warn'}">${o.status.replace('_',' ')}</span></div>
      ${o.sched&&o.sched!=='ASAP (30–40 min)'?`<p class="small muted"><i data-lucide="clock"></i> Scheduled: ${o.sched}</p>`:''}
      <div class="map-box" role="img" aria-label="Live map showing rider position">
        <svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 20 H100 M0 45 H100 M0 68 H100 M25 0 V80 M55 0 V80 M80 0 V80" stroke="var(--grid)" stroke-width=".6"/>
          <path d="M25 68 L55 45 L80 20" stroke="var(--primary)" stroke-width="1.2" fill="none" stroke-dasharray="3 2"/>
          <circle cx="${rx}" cy="${ry}" r="4" fill="var(--primary)"/>
          <circle cx="${rx}" cy="${ry}" r="6" fill="none" stroke="var(--primary)" class="pulse"/>
          <circle cx="25" cy="68" r="3" fill="var(--accent)"/><circle cx="80" cy="20" r="3" fill="var(--success)"/>
        </svg>
        <span class="badge info" style="position:absolute;top:10px;left:10px">ETA ${o.status==='delivered'?'Delivered':Math.max(2,34-idx*6)+' min'}</span>
      </div>
      <ul class="timeline">${steps.map((s,i)=>`
        <li class="${i<=idx?'done':''}"><span class="tdot">${i<=idx?'<i data-lucide="check"></i>':i+1}</span><span class="tlab">${labels[s]}</span>
        ${s==='picked_up'&&i===idx?'<span class="badge warn">arriving soon</span>':''}</li>`).join('')}</ul>
      ${rider?`<div class="card row"><div class="item-ic"><i data-lucide="bike"></i></div><div class="grow"><strong>${rider.name}</strong><div class="small muted">${rider.bike} · <span class="rating-ic"><i data-lucide="star"></i> ${rider.rating}</span></div></div>
        <a class="btn btn-ghost btn-sm" href="tel:+923001234567">Call</a></div>`:''}
      <div class="card" style="margin-top:14px"><strong>Delivery OTP: <span style="color:var(--primary);letter-spacing:.3em">${o.otp}</span></strong>
        <p class="small muted">Share this code with your rider at handover.</p></div>
      <div class="divider"></div>
      ${o.items.map(i=>`<div class="row" style="justify-content:space-between">
        <span class="row" style="gap:8px">${foodPic({img:i.image,alt:i.name,w:80,h:80,cls:'item-thumb',sizes:'48px'})}<span>${i.name} × ${i.qty}</span></span>
        <span>${Store.fmt(i.price*i.qty)}</span></div>`).join('')}
      <div class="row" style="justify-content:space-between;font-weight:700;margin-top:8px"><span>Total (${o.payment})</span><span>${Store.fmt(o.total)}</span></div>
      ${o.status==='delivered'?(rated?`
        <div class="card" style="margin-top:16px"><strong>Thanks for your rating!</strong>
          <p class="small muted" style="margin-top:6px">Restaurant ${this.stars(rated.restStars)} · Rider ${this.stars(rated.riderStars)}${rated.tip?' · Tip '+Store.fmt(rated.tip):''}</p>
          <button class="btn btn-primary btn-sm" style="margin-top:10px" onclick="QuickBite.reorder('${o.id}')"><i data-lucide="rotate-ccw"></i> Reorder</button></div>`:`
        <div class="card" style="margin-top:16px"><strong>Rate your experience</strong>
          <p class="small muted" style="margin-top:6px">Restaurant</p>
          <div class="row" role="radiogroup" aria-label="Rate restaurant">${[1,2,3,4,5].map(n=>`
            <button class="icon-btn" style="color:${n<=this.tmpRating.rest?'var(--accent-deep)':'var(--border-strong)'}" aria-label="${n} stars for restaurant"
              onclick="CustomerView.tmpRating.rest=${n};App.renderContent()"><i data-lucide="star"></i></button>`).join('')}</div>
          <p class="small muted" style="margin-top:8px">Rider ${rider?rider.name:''}</p>
          <div class="row" role="radiogroup" aria-label="Rate rider">${[1,2,3,4,5].map(n=>`
            <button class="icon-btn" style="color:${n<=this.tmpRating.rider?'var(--accent-deep)':'var(--border-strong)'}" aria-label="${n} stars for rider"
              onclick="CustomerView.tmpRating.rider=${n};App.renderContent()"><i data-lucide="star"></i></button>`).join('')}</div>
          <div class="row" style="margin-top:12px">
            <button class="btn btn-primary btn-sm" onclick="QuickBite.submitRating('${o.id}')">Submit rating</button>
            <button class="btn btn-ghost btn-sm" onclick="QuickBite.toast('Tip of Rs 100 sent to rider','ok')">Tip Rs 100</button>
            <button class="btn btn-ghost btn-sm" onclick="QuickBite.reorder('${o.id}')"><i data-lucide="rotate-ccw"></i> Reorder</button></div></div>`)
      :`<button class="btn btn-ghost btn-block" style="margin-top:16px" onclick="CustomerView.trackingId=null;App.renderContent()">Back to home</button>`}
      <button class="btn btn-ghost btn-block" style="margin-top:12px" onclick="CustomerView.chatOpen=true;App.renderContent()"><i data-lucide="message-circle"></i> Support chat</button>
    </div>`;
  },

  renderChat(){
    return `
    <div class="drawer" role="dialog" aria-modal="true" aria-label="Support chat">
      <button class="scrim" onclick="CustomerView.chatOpen=false;App.renderContent()" aria-label="Close chat"></button>
      <div class="panel">
        <div class="row"><h2 style="flex:1">Support chat</h2><button class="icon-btn" onclick="CustomerView.chatOpen=false;App.renderContent()" aria-label="Close"><i data-lucide="x"></i></button></div>
        <p class="small muted">FreshFleet Help · usually replies in 2 min</p><div class="divider"></div>
        <div id="chatlog" style="display:grid;gap:10px;min-height:200px;align-content:start">
          ${this.chatMsgs.map(m=>`<div class="small" style="max-width:85%;padding:10px 14px;border-radius:14px;${m.me
            ?'background:var(--primary);color:#fff;justify-self:end;border-bottom-right-radius:4px'
            :'background:var(--surface2);border:1px solid var(--border);justify-self:start;border-bottom-left-radius:4px'}">${m.t}</div>`).join('')
            ||'<p class="muted small">Hi Ayesha — how can we help with your order?</p>'}
        </div>
        <div class="row" style="margin-top:14px"><input id="chatin" placeholder="Type a message…" style="flex:1"
          onkeydown="if(event.key==='Enter')QuickBite.sendChat()">
          <button class="btn btn-primary btn-sm" onclick="QuickBite.sendChat()">Send</button></div>
      </div></div>`;
  }
};