// Restaurant Partner Dashboard view (Karahi Kings, r1)
const RestView = {
  tab:'orders', restId:'r1',
  cols:[['placed','New orders'],['accepted','Accepted'],['preparing','Preparing'],['ready','Ready for pickup']],
  editId:null, adding:false, addCat:false,
  mine(){ return Store.state.orders.filter(o=>o.restaurantId===this.restId); },
  byStatus(s){ return this.mine().filter(o=>o.status===s).sort((a,b)=>b.createdAt-a.createdAt); },
  stats(){
    const done=this.mine().filter(o=>o.status==='delivered');
    const rev=done.reduce((s,o)=>s+o.total,0);
    const mine=Store.restaurant(this.restId);
    return {rev, orders:done.length, aov:done.length?Math.round(rev/done.length):0, rating:mine.rating};
  },
  // image of an order's first item, looked up from the live menu (falls back to cover)
  orderThumb(o){
    const n=o.items[0]&&o.items[0].name;
    const it=n&&Object.values(Store.restaurant(this.restId).menu).flat().find(m=>m.name===n);
    return (it&&it.image)||(o.items[0]&&o.items[0].image)||Store.restaurant(this.restId).cover;
  },
  // dynamic prep-time estimator: base prep time + 4 min per order in the queue
  prepEstimate(){
    const r=Store.restaurant(this.restId);
    const queue=this.mine().filter(o=>['accepted','preparing'].includes(o.status)).length;
    return r.prepMinutes + queue*4;
  },
  // live preview for the image URL field in the add/edit dish forms
  preview(elId,url){
    const el=document.getElementById(elId); if(!el) return;
    if(!url||!QuickBite.validImgUrl(url)){ el.hidden=true; el.removeAttribute('src'); return; }
    el.hidden=false;
    el.onerror=()=>{ el.hidden=true; };
    el.src=url;
  },
  render(){
    const r=Store.restaurant(this.restId);
    return `
    <div class="wrap page">
      <div class="section-t" style="margin-top:0">
        <div><h1>${r.name} <span class="badge ${r.closed?'err':'ok'}">${r.closed?'Closed':'Live'}</span></h1>
          <p class="muted small">Partner dashboard · ${r.city}</p></div>
        <div class="row">
          <button class="btn ${r.closed?'btn-primary':'btn-danger'} btn-sm" onclick="QuickBite.toggleStoreOpen('${r.id}')">
            ${r.closed?'Open store':'Close store'}</button>
          ${['orders','menu','analytics','payouts'].map(t=>`<button class="chip" aria-pressed="${this.tab===t}" onclick="RestView.tab='${t}';RestView.editId=null;RestView.adding=false;RestView.addCat=false;App.render()">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}
        </div>
      </div>
      ${this.tab==='orders'?this.renderOrders():this.tab==='menu'?this.renderMenu():this.tab==='analytics'?this.renderAnalytics():this.renderPayouts()}
    </div>`;
  },
  renderOrders(){
    const s=this.stats(), est=this.prepEstimate();
    return `
    <div class="stats" style="margin-bottom:18px">
      <div class="stat"><span class="l"><i data-lucide="wallet"></i> Revenue (delivered)</span><span class="v">${Store.fmt(s.rev)}</span><span class="d up"><i data-lucide="trending-up"></i> +12% vs last week</span></div>
      <div class="stat"><span class="l"><i data-lucide="package"></i> Orders</span><span class="v">${s.orders}</span><span class="d up"><i data-lucide="trending-up"></i> +3 today</span></div>
      <div class="stat"><span class="l"><i data-lucide="receipt"></i> Avg order value</span><span class="v">${Store.fmt(s.aov)}</span></div>
      <div class="stat"><span class="l"><i data-lucide="timer"></i> Est. prep time</span><span class="v">${est} min</span>
        <span class="d ${est>40?'down':'up'}">${est>40?'Queue is heavy — consider closing':'Queue is manageable'}</span></div>
    </div>
    <div class="card row" style="margin-bottom:16px">
      <span class="l muted small" style="flex:1"><i data-lucide="clock"></i> Base prep time (applies to every new order's ETA)</span>
      <input id="prepmin" type="number" min="5" max="120" value="${Store.restaurant(this.restId).prepMinutes}" style="width:90px" aria-label="Base prep time in minutes">
      <button class="btn btn-ghost btn-sm" onclick="QuickBite.restSetPrep('${this.restId}',document.getElementById('prepmin').value)">Save</button>
    </div>
    <div class="kanban">
      ${this.cols.map(([st,label])=>`
        <div class="kcol"><h3>${label} <span>${this.byStatus(st).length}</span></h3>
        ${this.byStatus(st).map(o=>`
          <div class="kcard">
            <div class="row" style="justify-content:space-between"><strong>${o.id}</strong><span class="badge ${o.payment==='COD'?'warn':'info'}">${o.payment}</span></div>
            <div class="row" style="margin:8px 0;align-items:flex-start">
              ${foodPic({img:this.orderThumb(o),alt:'Food from order '+o.id,w:80,h:80,cls:'kthumb',sizes:'48px'})}
              <p class="small muted" style="flex:1;min-width:0">${o.customer} · ${o.items.reduce((a,i)=>a+i.qty,0)} items · ${Store.fmt(o.total)}<br>${o.items.map(i=>i.name+' ×'+i.qty).join(', ')}</p>
            </div>
            ${o.instructions?`<p class="small" style="color:var(--warning)"><i data-lucide="clipboard-list"></i> ${o.instructions}</p>`:''}
            <div class="row" style="margin-top:8px">
              ${st==='placed'?`<button class="btn btn-primary btn-sm" onclick="QuickBite.advance('${o.id}','accepted')">Accept</button>
                <button class="btn btn-danger btn-sm" onclick="QuickBite.reject('${o.id}')">Reject</button>`:''}
              ${st==='accepted'?`<button class="btn btn-primary btn-sm" onclick="QuickBite.advance('${o.id}','preparing')">Start preparing</button>`:''}
              ${st==='preparing'?`<button class="btn btn-primary btn-sm" onclick="QuickBite.advance('${o.id}','ready')">Mark ready</button>`:''}
              ${st==='ready'?`<span class="badge warn">Awaiting rider…</span>`:''}
            </div></div>`).join('') || '<p class="small muted">No orders</p>'}
        </div>`).join('')}
    </div>`;
  },
  renderMenu(){
    const r=Store.restaurant(this.restId);
    return `
    <div class="row" style="margin-bottom:14px">
      <button class="btn btn-primary btn-sm" onclick="RestView.adding=!RestView.adding;RestView.editId=null;App.render()"><i data-lucide="${this.adding?'minus':'plus'}"></i> ${this.adding?'Cancel':'Add item'}</button>
      <button class="btn btn-ghost btn-sm" onclick="RestView.addCat=!RestView.addCat;App.render()"><i data-lucide="${this.addCat?'minus':'plus'}"></i> ${this.addCat?'Cancel':'Add category'}</button>
    </div>
    ${this.addCat?`<div class="card row" style="margin-bottom:14px">
      <input id="newcat" placeholder="Category name, e.g. Drinks" style="flex:1" aria-label="New category name">
      <button class="btn btn-primary btn-sm" onclick="QuickBite.restAddCategory('${r.id}',document.getElementById('newcat').value)">Create</button></div>`:''}
    ${this.adding?`<div class="card" style="margin-bottom:14px">
      <div class="row">
        <div class="field" style="flex:2"><label for="nin">Item name</label><input id="nin" placeholder="e.g. Chicken Pulao"></div>
        <div class="field" style="flex:1"><label for="nip">Price (Rs)</label><input id="nip" type="number" min="1" placeholder="450"></div>
      </div>
      <div class="row">
        <div class="field" style="flex:1"><label for="nic">Category</label>
          <select id="nic">${Object.keys(r.menu).map(c=>`<option>${c}</option>`).join('')}</select></div>
        <div class="field" style="flex:1"><label for="nit">Tag</label>
          <select id="nit"><option value="">None</option><option>Bestseller</option><option>Spicy</option><option>Veg</option></select></div>
        <div style="align-self:flex-end"><button class="btn btn-primary btn-sm" onclick="QuickBite.restAddItem('${r.id}')">Save item</button></div>
      </div>
      <div class="field" style="margin-top:4px"><label for="nimg">Image URL (optional — a matching photo is attached automatically otherwise)</label>
        <input id="nimg" type="url" placeholder="https://images.unsplash.com/photo-…" inputmode="url"
          oninput="RestView.preview('nimgprev',this.value)" aria-describedby="nimgprev">
        <img id="nimgprev" class="img-prev" alt="Live preview of the dish image" hidden width="480" height="240">
      </div>
    </div>`:''}
    ${Object.entries(r.menu).map(([cat,items])=>`
      <h2 class="menu-cat">${items.length&&items[0].image?foodPic({img:items[0].image,alt:cat+' category dishes',w:80,h:80,cls:'cat-thumb',sizes:'40px'}):''}${cat} <span class="badge">${items.length}</span></h2>
      ${items.length?items.map(it=>this.itemRow(r,it,cat)).join(''):'<p class="small muted">No items in this category yet.</p>'}`).join('')}
    <h2 class="menu-cat">Modifiers (add-ons offered at checkout)</h2>
    <div class="card">${ADDONS.map(a=>`
      <label class="row" style="cursor:pointer;padding:8px 0;justify-content:space-between">
        <span class="row"><input type="checkbox" style="width:auto;min-height:0" ${r.addons.includes(a.id)?'checked':''}
          onchange="QuickBite.toggleRestAddon('${r.id}','${a.id}')"> <strong>${a.name}</strong></span>
        <span class="price">+ ${Store.fmt(a.price)}</span></label>`).join('')}</div>`;
  },
  itemRow(r,it,cat){
    if(this.editId===it.id) return `
      <div class="item-row" style="border-color:var(--primary)">
        <div class="grow">
          <div class="row"><div class="field" style="flex:2"><label for="en">Name</label><input id="en" value="${it.name}"></div>
          <div class="field" style="flex:1"><label for="ep">Price</label><input id="ep" type="number" min="1" value="${it.price}"></div></div>
          <div class="field"><label for="eimg">Image URL (leave empty to use the matching library photo)</label>
            <input id="eimg" type="url" value="${it.image||''}" inputmode="url"
              oninput="RestView.preview('eimgprev',this.value)" aria-describedby="eimgprev">
            <img id="eimgprev" class="img-prev" alt="Live preview of the dish image" hidden width="480" height="240">
          </div>
          <div class="row"><button class="btn btn-primary btn-sm" onclick="QuickBite.restSaveItem('${r.id}','${it.id}')">Save</button>
          <button class="btn btn-ghost btn-sm" onclick="RestView.editId=null;App.render()">Cancel</button></div>
        </div></div>`;
    return `<div class="item-row ${it.available?'':'oos'}">
      ${foodPic({img:it.image,alt:it.name+' at '+r.name,w:160,h:160,cls:'item-thumb',sizes:'80px'})}
      <div class="grow"><strong>${it.name}</strong> ${it.tag?`<span class="badge info">${it.tag}</span>`:''}
        <div class="price">${Store.fmt(it.price)}</div>
        ${it.available?'':'<span class="badge err">Out of stock</span>'}
        ${it.image?'':'<span class="badge">No image</span>'}</div>
      <button class="btn btn-ghost btn-sm" onclick="RestView.editId='${it.id}';App.render()" aria-label="Edit ${it.name}">Edit</button>
      <button class="btn ${it.available?'btn-ghost':'btn-primary'} btn-sm" onclick="QuickBite.toggleItem('${r.id}','${it.id}')" aria-label="Toggle availability of ${it.name}">
        ${it.available?'Out of stock':'Back in stock'}</button></div>`;
  },
  renderAnalytics(){
    const done=this.mine().filter(o=>o.status==='delivered');
    // revenue grouped by day (last 7 days)
    const days=[...Array(7)].map((_,k)=>{
      const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-(6-k));
      const next=d.getTime()+86400000;
      const rev=done.filter(o=>o.createdAt>=d.getTime()&&o.createdAt<next).reduce((s,o)=>s+o.total,0);
      return {label:d.toLocaleDateString('en',{weekday:'short'}),rev};
    });
    const max=Math.max(...days.map(d=>d.rev),1);
    // top items by quantity
    const tally={};
    this.mine().forEach(o=>o.items.forEach(i=>{ tally[i.name]=(tally[i.name]||0)+i.qty; }));
    const top=Object.entries(tally).sort((a,b)=>b[1]-a[1]).slice(0,5);
    const maxQ=Math.max(...top.map(t=>t[1]),1);
    const s=this.stats();
    return `
    <div class="stats" style="margin-bottom:18px">
      <div class="stat"><span class="l">Delivered orders</span><span class="v">${s.orders}</span></div>
      <div class="stat"><span class="l">Revenue</span><span class="v">${Store.fmt(s.rev)}</span></div>
      <div class="stat"><span class="l">Avg order value</span><span class="v">${Store.fmt(s.aov)}</span></div>
      <div class="stat"><span class="l">Rating</span><span class="v rating-ic"><i data-lucide="star"></i> ${s.rating}</span></div>
    </div>
    <div class="section-t"><h2>Revenue — last 7 days</h2></div>
    <div class="card">${days.map(d=>`
      <div class="row" style="margin-bottom:8px"><span class="small muted" style="width:44px">${d.label}</span>
        <div style="flex:1;height:10px;background:var(--surface2);border-radius:99px;overflow:hidden">
          <div style="width:${d.rev/max*100}%;height:100%;background:var(--primary);border-radius:99px;transition:width .4s"></div></div>
        <strong class="small" style="width:90px;text-align:right">${Store.fmt(d.rev)}</strong></div>`).join('')}</div>
    <div class="section-t"><h2>Top items</h2></div>
    <div class="card">${top.length?top.map(([name,q])=>{
      const it=Object.values(Store.restaurant(this.restId).menu).flat().find(m=>m.name===name);
      return `<div class="row" style="margin-bottom:8px">
        ${foodPic({img:it?it.image:'',alt:name,w:60,h:60,cls:'kthumb',sizes:'40px'})}
        <span class="small" style="flex:1">${name}</span>
        <div style="flex:1;height:10px;background:var(--surface2);border-radius:99px;overflow:hidden">
          <div style="width:${q/maxQ*100}%;height:100%;background:var(--accent);border-radius:99px"></div></div>
        <strong class="small" style="width:60px;text-align:right">×${q}</strong></div>`;}).join('')
      :'<p class="small muted">No sales recorded yet.</p>'}</div>`;
  },
  renderPayouts(){
    const s=this.stats(), commission=Math.round(s.rev*0.18);
    const rows=this.mine().filter(o=>o.status==='delivered');
    return `
    <div class="stats" style="margin-bottom:18px">
      <div class="stat"><span class="l">Gross earnings</span><span class="v">${Store.fmt(s.rev)}</span></div>
      <div class="stat"><span class="l">Commission (18%)</span><span class="v">− ${Store.fmt(commission)}</span></div>
      <div class="stat"><span class="l">Net payable</span><span class="v" style="color:var(--success)">${Store.fmt(s.rev-commission)}</span></div>
    </div>
    <div class="tbl-wrap"><table><caption class="small muted" style="text-align:left;padding:10px 14px">Payout history</caption>
      <thead><tr><th scope="col">Order</th><th scope="col">Date</th><th scope="col">Total</th><th scope="col">Your share</th><th scope="col">Status</th></tr></thead>
      <tbody>${rows.map(o=>`<tr><td>${o.id}</td><td>${new Date(o.createdAt).toLocaleDateString()}</td>
        <td>${Store.fmt(o.total)}</td><td>${Store.fmt(Math.round(o.total*0.82))}</td><td><span class="badge ok">Paid</span></td></tr>`).join('')||'<tr><td colspan="5" class="muted">No payouts yet</td></tr>'}</tbody>
    </table></div>`;
  }
};