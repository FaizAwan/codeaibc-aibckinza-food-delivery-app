// App shell: routing, auth/role picker, toasts, global actions
const App = { view:'login', guest:false };

App.routes = { customer:CustomerView, restaurant:RestView, rider:RiderView, admin:AdminView };

// FreshFleet logo mark: leaf tile with an amber bolt — inline SVG, no external asset
App.logo = function(size){
  size = size || 30;
  return `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="var(--primary)"/>
    <path d="M16 5.5c4.4 2.2 7.5 6 7.5 10.2 0 4.3-3.1 8-7.5 10.3-4.4-2.3-7.5-6-7.5-10.3 0-4.2 3.1-8 7.5-10.2z" fill="rgba(255,255,255,.22)"/>
    <path d="M17.8 8.5l-5.6 8.6h3.4l-1.4 6.4 5.6-8.9h-3.5z" fill="var(--accent)"/>
  </svg>`;
};

// FULL render: shell (topbar) + active view content. Used on view switches only.
App.render = function(){
  const root=document.getElementById('app');
  if(App.view==='login'){ root.innerHTML=App.loginScreen(); }
  else{
    root.innerHTML= App.shell(`<div id="view" class="view-fade">${App.routes[App.view].render()}</div>`);
  }
  if(window.lucide) lucide.createIcons();
  if(App.view==='rider') RiderView.startCountdown();
};

// TARGETED render: updates only the active view's content node — the topbar,
// focus and scroll position stay untouched. Used for all store-driven updates.
App.renderContent = function(){
  const el=document.getElementById('view');
  if(!el || App.view==='login'){ App.render(); return; }
  el.innerHTML=App.routes[App.view].render();
  if(window.lucide) lucide.createIcons();
  if(App.view==='rider') RiderView.startCountdown();
};

// screen-reader announcer for state changes (order confirmed, status changed…)
App.announce = function(msg){
  const live=document.getElementById('live');
  if(live){ live.textContent=''; requestAnimationFrame(()=>{ live.textContent=msg; }); }
};

App.shell = function(content){
  const names={customer:'Customer App',restaurant:'Restaurant Dashboard',rider:'Rider App',admin:'Super Admin'};
  return `
  <header class="topbar"><div class="wrap topbar-in">
    <a href="#" class="logo" onclick="App.go('login');return false">${App.logo()}Fresh<span class="bite">Fleet</span></a>
    <span class="badge info mobile-only">${names[App.view]}</span>
    <nav class="row spacer" aria-label="Interface switcher" style="justify-content:flex-end">
      ${Object.entries(names).map(([k,n])=>`<button class="chip" aria-pressed="${App.view===k}" onclick="App.go('${k}')">${n.replace(' App','').replace(' Dashboard','').replace(' Super','')}</button>`).join('')}
    </nav>
    <button class="icon-btn" onclick="App.go('login')" aria-label="Log out"><i data-lucide="log-out"></i></button>
  </div></header>
  <div id="live" aria-live="polite" class="sr-only"></div>${content}`;
};

App.go = function(v,guest){
  if(guest!==undefined) App.guest=!!guest;
  App.view=v; CustomerView.cartOpen=false; CustomerView.checkout=false;
  CustomerView.detail=null; CustomerView.chatOpen=false;
  RiderView.chatOpen=false;
  window.scrollTo(0,0); App.render();
};

App.loginScreen = function(){
  return `
  <div class="login"><div class="login-card">
    <div>
      <span class="logo" style="font-size:1.5rem">${App.logo(38)}Fresh<span class="bite">Fleet</span></span>
      <h1 style="margin-top:14px">Pakistan's food, <span class="grad">delivered in minutes.</span></h1>
      <p class="muted" style="margin-top:10px;max-width:46ch">One platform, four experiences. Order from Karachi, Lahore & Islamabad's best kitchens, run your restaurant, deliver and earn, or operate the whole network live.</p>
      <div class="trust">
        <span><i data-lucide="lock"></i> Secure payments</span>
        <span><i data-lucide="star"></i> 4.8 avg rating</span>
        <span><i data-lucide="bike"></i> 1,200+ riders</span>
        <span><i data-lucide="credit-card"></i> JazzCash · EasyPaisa · COD</span>
      </div>
    </div>
    <div class="card">
      <h2 style="font-size:1.1rem">Choose a demo account</h2>
      <p class="small muted" style="margin:4px 0 14px">Each role opens a fully working interface sharing one live order engine.</p>
      <div class="role-grid">
        <button class="role-btn" onclick="App.go('customer',false)"><span class="ic"><i data-lucide="shopping-bag"></i></span><span><strong>Customer — Ayesha</strong><small>Browse, order & track live</small></span></button>
        <button class="role-btn" onclick="App.go('restaurant')"><span class="ic"><i data-lucide="chef-hat"></i></span><span><strong>Restaurant — Karahi Kings</strong><small>Accept orders, manage menu</small></span></button>
        <button class="role-btn" onclick="App.go('rider')"><span class="ic"><i data-lucide="bike"></i></span><span><strong>Rider — Bilal Ahmed</strong><small>Offers, navigation & earnings</small></span></button>
        <button class="role-btn" onclick="App.go('admin')"><span class="ic"><i data-lucide="shield"></i></span><span><strong>Super Admin</strong><small>GMV, live map & approvals</small></span></button>
      </div>
      <button class="btn btn-ghost btn-block" style="margin-top:12px" onclick="App.go('customer',true)"><i data-lucide="eye"></i> Browse as guest</button>
      <p class="small muted" style="margin-top:12px">Demo data resets via the reset button in the header of any screen. Data lives only in this browser (localStorage).</p>
    </div>
  </div></div>`;
};

// ---------- global actions ----------
const QuickBite = {
  toast(msg,kind){
    const t=document.createElement('div'); t.className='toast '+(kind||''); t.textContent=msg;
    document.getElementById('toasts').appendChild(t);
    setTimeout(()=>t.remove(),3800);
  },
  beep(){
    try{ const ctx=new (window.AudioContext||window.webkitAudioContext)();
      const o=ctx.createOscillator(), g=ctx.createGain();
      o.connect(g); g.connect(ctx.destination); o.frequency.value=880; g.gain.value=.08;
      o.start(); o.stop(ctx.currentTime+.18);
    }catch(e){}
  },
  // basic image URL validation for the partner dish forms: must be http(s) with a host
  validImgUrl(url){
    if(typeof url!=='string') return false;
    try{ const u=new URL(url); return u.protocol==='http:'||u.protocol==='https:'; }
    catch(e){ return false; }
  },
  // ---- inline form validation helpers ----
  // show a clear message under a field and mark the input invalid; the message is
  // announced to screen readers because it is plain text next to the input
  fieldError(inputId,msg){
    const input=document.getElementById(inputId);
    if(input){ input.classList.add('invalid');
      input.setAttribute('aria-invalid','true');
      input.addEventListener('input',()=>QuickBite.clearFieldError(inputId),{once:true});
    }
    // remove any previous message for this field, then append a fresh one
    const prev=document.getElementById('err_'+inputId); if(prev) prev.remove();
    if(!input) return;
    const m=document.createElement('p');
    m.id='err_'+inputId; m.className='err-msg'; m.setAttribute('role','alert');
    m.innerHTML='<i data-lucide="alert-circle"></i> ';
    m.appendChild(document.createTextNode(msg));
    // Placement: the message must always land on its OWN line below the input.
    // - If the input lives in a .field block, append there (normal case).
    // - Otherwise (e.g. an input inside a flex .row), wrap the message in a
    //   full-width block and insert it AFTER the whole row, so flex layout
    //   cannot pull it up onto the same line as the input.
    const host=input.closest('.field');
    if(host){ host.appendChild(m); }
    else{
      const wrap=document.createElement('div');
      wrap.style.width='100%'; wrap.appendChild(m);
      const row=input.closest('.row');
      if(row&&row.parentElement){ row.after(wrap); }
      else{ input.after(wrap); }
    }
    if(window.lucide) lucide.createIcons();
  },
  clearFieldError(inputId){
    const input=document.getElementById(inputId);
    if(input){ input.classList.remove('invalid'); input.removeAttribute('aria-invalid'); }
    const m=document.getElementById('err_'+inputId); if(m) m.remove();
  },
  // debounced search: typing re-renders only after the user pauses (250ms)
  searchInput(val){
    CustomerView.search=val;
    clearTimeout(this._searchTimer);
    this._searchTimer=setTimeout(()=>App.renderContent(),250);
  },
  // open the item customisation modal
  openItem(restId,itemId){
    CustomerView.detail={restId,itemId};
    CustomerView.draft={spice:'Medium',addons:[],note:''};
    App.renderContent();
  },
  confirmAdd(restId,itemId){
    const r=Store.restaurant(restId);
    const it=Object.values(r.menu).flat().find(i=>i.id===itemId);
    const d=CustomerView.draft;
    const note=(document.getElementById('note')||{}).value||d.note;
    if(Store.state.cart && Store.state.cart.restId!==restId){
      this.toast('Cart already has items from another restaurant','err'); return;
    }
    Store.addToCart(restId,it,{spice:d.spice,addons:d.addons.map(id=>ADDONS.find(a=>a.id===id)),note});
    CustomerView.detail=null;
    this.toast(it.name+' added to cart','ok'); App.renderContent();
  },
  saveAddress(){
    const label=(document.getElementById('alab')||{}).value||'Other';
    const text=(document.getElementById('atxt')||{}).value||'';
    if(!text.trim()){
      this.fieldError('atxt','Please enter the full address — street, area and city.');
      this.toast('Address is required to save','err'); return;
    }
    Store.addAddress(label,text.trim());
    CustomerView.addAddr=false;
    this.toast('Address saved','ok'); App.renderContent();
  },
  place(e){
    e.preventDefault();
    if(App.guest){ this.toast('Please log in to place an order','err'); return; }
    if(!Store.state.cart||!Store.state.cart.items.length){
      this.toast('Your cart is empty — add items before checking out','err');
      CustomerView.checkout=false; App.renderContent(); return;
    }
    const addrEl=document.getElementById('addr');
    if(!addrEl||!addrEl.value.trim()){
      this.fieldError('addr','Please choose a delivery address.');
      this.toast('Delivery address is missing','err'); return;
    }
    const t=Store.totals(); if(!t) return;
    const o=Store.placeOrder({
      restId:Store.state.cart?Store.state.cart.restId:null,
      customer:'Ayesha Siddiqui',
      address:addrEl.value,
      sched:document.getElementById('sched').value,
      instructions:document.getElementById('instr').value,
      payment:document.getElementById('pay').value, totals:t});
    CustomerView.checkout=false; CustomerView.trackingId=o.id;
    this.toast('Order '+o.id+' placed! Restaurant notified','ok');
    App.announce('Order '+o.id+' confirmed. You can track it live now.');
    App.render();
  },
  advance(id,to){
    if(Store.transition(id,to)){
      this.toast('Order '+id+' → '+to.replace('_',' '),'ok');
      App.announce('Order '+id+' is now '+to.replace('_',' '));
      App.renderContent();
    }
  },
  reject(id){
    const o=Store.order(id); if(!o) return;
    const reason=prompt('Reason for rejecting order '+id+'? (customer is refunded)','Out of stock');
    if(reason===null) return;
    o.status='rejected'; o.events.push(['rejected',Date.now()]); o.rejectReason=reason;
    Store.log('order_rejected',id+' ('+reason+')');
    Store.emit('order:update',o); this.toast('Order '+id+' rejected','err');
    App.announce('Order '+id+' was rejected');
    App.renderContent();
  },
  // ---- restaurant partner actions ----
  toggleStoreOpen(restId){
    const r=Store.restaurant(restId);
    Store.setOpen(restId,r.closed); // closed=true -> open it
    this.toast(r.closed?'Store is open — accepting orders':'Store closed — hidden from customers','ok'); App.renderContent();
  },
  restSetPrep(restId,val){
    Store.setPrep(restId,val);
    this.toast('Base prep time set to '+Store.restaurant(restId).prepMinutes+' min','ok'); App.renderContent();
  },
  restAddCategory(restId,name){
    if(!name||!name.trim()){
      this.fieldError('newcat','Category name cannot be empty.');
      this.toast('Enter a category name','err');
      return; // stay on the form so the inline error remains visible
    }
    if(Store.addCategory(restId,name)){
      RestView.addCat=false;
      this.toast('Category "'+name.trim()+'" created','ok');
      App.renderContent(); // re-render only after a successful save
    } else {
      this.fieldError('newcat','This category already exists for your restaurant.');
      this.toast('Category already exists or is invalid','err');
      return; // duplicate name: keep the form and the inline error on screen
    }
  },
  restAddItem(restId){
    const nameEl=document.getElementById('nin'), priceEl=document.getElementById('nip');
    const data={name:nameEl.value,price:priceEl.value,
      tag:document.getElementById('nit').value||null,
      image:(document.getElementById('nimg')||{value:''}).value.trim()};
    const cat=document.getElementById('nic').value;
    let bad=false;
    if(!data.name.trim()){ this.fieldError('nin','Item name is required.'); bad=true; }
    if(!(+data.price>0)){ this.fieldError('nip','Price must be a number above 0.'); bad=true; }
    if(bad){ this.toast('Please fix the highlighted fields','err'); return; }
    if(data.image&&!this.validImgUrl(data.image)){
      this.fieldError('nimg','Image URL must start with http:// or https://');
      this.toast('Invalid image URL','err'); return;
    }
    if(Store.addMenuItem(restId,cat,data)){
      RestView.adding=false; this.toast(data.name.trim()+' added to '+cat,'ok');
    } else this.toast('Could not save item','err');
    App.renderContent();
  },
  restSaveItem(restId,itemId){
    const fields={name:document.getElementById('en').value,price:document.getElementById('ep').value,
      image:(document.getElementById('eimg')||{value:undefined}).value};
    let bad=false;
    if(!fields.name.trim()){ this.fieldError('en','Item name cannot be empty.'); bad=true; }
    if(!(+fields.price>0)){ this.fieldError('ep','Price must be a number above 0.'); bad=true; }
    if(bad){ this.toast('Please fix the highlighted fields','err'); return; }
    if(fields.image&&fields.image.trim()&&!this.validImgUrl(fields.image.trim())){
      this.fieldError('eimg','Image URL must start with http:// or https://');
      this.toast('Invalid image URL','err'); return;
    }
    if(Store.updateMenuItem(restId,itemId,fields)){ RestView.editId=null; this.toast('Item updated','ok'); }
    else this.toast('Price must be above 0','err');
    App.renderContent();
  },
  toggleRestAddon(restId,addonId){
    Store.toggleAddon(restId,addonId);
    this.toast('Modifier availability updated','ok'); App.renderContent();
  },
  toggleItem(restId,itemId){
    Store.toggleItemAvail(restId,itemId);
    this.toast('Availability updated','ok'); App.renderContent();
  },
  // ---- rider actions ----
  toggleOnline(){
    const r=Store.rider('rd1'); r.online=!r.online;
    Store.log('rider_'+(r.online?'online':'offline'),'rd1'); Store.emit('rider');
    this.toast(r.online?'You are online — offers incoming':'You are offline','ok'); App.renderContent();
  },
  acceptOffer(id){
    if(Store.acceptOffer(id,'rd1')){ this.toast('Offer accepted — head to the restaurant!','ok'); App.renderContent(); }
    else this.toast('Offer expired','err');
  },
  declineOffer(id){ delete Store.state.riderOffers[id]; Store.emit('rider'); this.toast('Offer declined'); App.renderContent(); },
  // masked call: real apps proxy through Twilio/connectors so numbers stay hidden
  callCustomer(id){
    this.toast('Connecting masked call for '+id+' … both numbers stay hidden','ok');
  },
  captureProof(id){
    RiderView.proof[id]=Object.assign({photo:false},RiderView.proof[id],{photo:true});
    const o=Store.order(id); if(o) o.proofPhoto=true;
    Store.emit('rider');
    this.toast('Photo proof captured for '+id,'ok'); App.renderContent();
  },
  completeDelivery(id){
    const val=document.getElementById('otp').value.trim();
    const o=Store.order(id);
    if(!val){ this.fieldError('otp','Enter the 4-digit OTP shown on the customer\u2019s tracking screen.');
      this.toast('OTP is required to complete delivery','err'); return; }
    if(val!==o.otp){ this.fieldError('otp','That OTP does not match — ask the customer to read it again.');
      this.toast('Wrong OTP — ask the customer again','err'); return; }
    if(!o.proofPhoto){ this.toast('Photo proof is required before completing delivery','err'); return; }
    Store.transition(id,'delivered');
    this.toast('Delivery complete! Rs '+(o.riderPayout||180)+' added','ok');
    App.announce('Delivery complete. '+o.id+' has been delivered.');
    App.renderContent();
  },
  settleCash(){
    const rec=Store.settleCash('rd1');
    if(rec) this.toast('Cash '+Store.fmt(rec.amount)+' handed over — logged','ok');
    else this.toast('Nothing to settle','err');
    App.renderContent();
  },
  riderChatSend(){
    const el=document.getElementById('rchatin'); if(!el) return;
    const txt=el.value.trim();
    if(!txt){ this.fieldError('rchatin','Type a message before sending.'); return; }
    const rv=RiderView;
    rv.chatMsgs.push({me:true,t:txt});
    const reply='Shukriya! I\u2019m at the gate — please share the OTP when you collect.';
    el.value='';
    App.renderContent();
    setTimeout(()=>{ rv.chatMsgs.push({me:false,t:reply}); if(rv.chatOpen) App.renderContent(); },700);
  },
  // ---- customer post-order ----
  submitRating(orderId){
    const r=CustomerView.tmpRating;
    Store.addRating(orderId,r.rest,r.rider,0);
    this.toast('Rating submitted — thank you!','ok'); App.renderContent();
  },
  reorder(orderId){
    const o=Store.order(orderId); if(!o) return;
    const r=Store.restaurant(o.restaurantId);
    Store.state.cart={restId:o.restaurantId,items:[],promo:null};
    o.items.forEach(i=>{
      const live=Object.values(r.menu).flat().find(m=>m.name===i.name);
      Store.state.cart.items.push({key:i.name+'|reorder',id:live?live.id:i.name,name:i.name,
        image:i.image||'',unit:i.price,qty:i.qty,spice:i.spice||null,addons:i.addons||[],note:i.note||''});
    });
    CustomerView.trackingId=null;
    this.toast('Items added back to your cart','ok'); App.render();
  },
  sendChat(){
    const el=document.getElementById('chatin'); if(!el) return;
    const txt=el.value.trim();
    if(!txt){ this.fieldError('chatin','Type a message before sending.'); return; }
    const cv=CustomerView;
    cv.chatMsgs.push({me:true,t:txt});
    const reply = txt.toLowerCase().includes('refund') ? 'I\u2019ve raised a refund request — it reaches your account in 3–5 working days.'
      : txt.toLowerCase().includes('late') ? 'Sorry for the wait! Your order is prioritised — the kitchen has been pinged.'
      : 'Thanks for reaching out! A FreshFleet agent will reply within 2 minutes. Meanwhile, how else can I help?';
    el.value='';
    App.renderContent();
    setTimeout(()=>{ cv.chatMsgs.push({me:false,t:reply}); if(cv.chatOpen) App.renderContent(); },700);
  },
  toggleRest(id){
    const r=Store.restaurant(id); r.status=r.status==='Open'?'Suspended':'Open';
    Store.log('restaurant_'+r.status.toLowerCase(),id); Store.emit('admin');
    this.toast(r.name+' is now '+r.status, r.status==='Open'?'ok':'err'); App.renderContent();
  },
  toggleRider(id){
    const r=Store.rider(id); r.online=!r.online; Store.emit('admin');
    this.toast(r.name+' set '+(r.online?'online':'offline'),'ok'); App.renderContent();
  },
  // ---- super admin actions ----
  adminSetCommission(restId){
    const v=+document.getElementById('com_'+restId).value;
    if(!(v>=0&&v<=40)){ this.toast('Commission must be 0–40%','err'); return; }
    Store.setCommission(restId,v);
    this.toast('Commission set to '+v+'%','ok'); App.renderContent();
  },
  adminSetZone(city){
    const raw=document.getElementById('zone_'+city).value.trim();
    if(raw!==''&&!(+raw>=0)){ this.toast('Zone fee must be 0 or more','err'); return; }
    Store.setZoneFee(city,raw===''?null:+raw);
    this.toast(raw===''?city+': using restaurant default fees':city+' zone fee set to '+Store.fmt(+raw),'ok'); App.renderContent();
  },
  adminSurge(){
    const city=document.getElementById('surgecity').value;
    const mult=+document.getElementById('surgemult').value;
    if(!(mult>=1&&mult<=3)){ this.fieldError('surgemult','Multiplier must be between 1 and 3.');
      this.toast('Multiplier must be between 1 and 3','err'); return; }
    Store.setSurge(city,mult);
    this.toast('Surge config saved: '+city+' ×'+mult,'ok'); App.renderContent();
  },
  adminSurgeToggle(){
    Store.toggleSurge();
    const s=Store.state.surge;
    this.toast(s.on?'Surge ACTIVE in '+s.city+' — delivery fees ×'+s.mult:'Surge deactivated',s.on?'err':'ok'); App.renderContent();
  },
  adminSavePromo(){
    const codeEl=document.getElementById('pcode'), pctEl=document.getElementById('ppct');
    const code=codeEl.value, pct=pctEl.value;
    const res=Store.savePromo(code,pct);
    if(res.ok){
      codeEl.value=''; pctEl.value='';
      this.toast('Promo '+code.toUpperCase().trim()+' is live','ok');
      App.renderContent(); // re-render only on success
      return;
    }
    // Failure: pick the offending field EXPLICITLY from the failure reason
    // (mirrors Store.savePromo's validation order) and stop — no re-render,
    // so the inline error and the typed values stay on screen.
    const clean=(code||'').toUpperCase().trim();
    const badCode=!/^[A-Z0-9]{3,20}$/.test(clean)||!!Store.state.promos[clean];
    this.fieldError(badCode?'pcode':'ppct',res.msg);
    this.toast(res.msg,'err');
  },
  adminToggleFeatured(restId){
    Store.toggleFeatured(restId);
    const r=Store.restaurant(restId);
    this.toast(r.featured?r.name+' featured on customer home':r.name+' removed from featured',r.featured?'ok':'err'); App.renderContent();
  },
  adminResolveTicket(id,refund){
    if(Store.resolveTicket(id,refund)){
      this.toast(refund?'Refund issued for ticket '+id:'Ticket '+id+' resolved','ok');
    } else this.toast('Ticket already resolved','err');
    App.renderContent();
  }
};

// rider offer countdown (30s, then expires)
RiderView.startCountdown = function(){
  clearInterval(RiderView.offerTimer);
  const offs=Object.keys(Store.state.riderOffers);
  if(!offs.length) return;
  RiderView.offerLeft=30;
  RiderView.offerTimer=setInterval(()=>{
    RiderView.offerLeft--;
    const el=document.getElementById('cd');
    if(el) el.textContent=RiderView.offerLeft+'s';
    if(RiderView.offerLeft<=0){
      offs.forEach(id=>delete Store.state.riderOffers[id]);
      clearInterval(RiderView.offerTimer);
      QuickBite.toast('Offer expired','err'); App.renderContent();
    }
  },1000);
};

// cross-view real-time reactions (the "Socket.io" of the demo).
// Store events update only the active view's content node — the shell never re-renders.
Store.on((type,payload)=>{
  if(type==='order:new'){ QuickBite.beep(); QuickBite.toast('New order '+payload.id+' — Rs '+payload.total); App.announce('New order '+payload.id+' received.'); }
  if(type==='order:update'&&payload.status==='ready'){ QuickBite.toast('Order '+payload.id+' is ready — rider offer sent'); App.announce('Order '+payload.id+' is ready for pickup.'); }
  if(type!=='cart') App.renderContent();
});

Store.init();
Store.normaliseEvents();
App.render();