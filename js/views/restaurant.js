// Restaurant Partner Dashboard view (Karahi Kings, r1)
const RestView = {
  tab:'orders', restId:'r1', menuTab:false,
  cols:[['placed','New orders'],['accepted','Accepted'],['preparing','Preparing'],['ready','Ready for pickup']],
  mine(){ return Store.state.orders.filter(o=>o.restaurantId===this.restId); },
  byStatus(s){ return this.mine().filter(o=>o.status===s).sort((a,b)=>b.createdAt-a.createdAt); },
  stats(){
    const done=this.mine().filter(o=>o.status==='delivered');
    const rev=done.reduce((s,o)=>s+o.total,0);
    const mine=Store.restaurant(this.restId);
    return {rev, orders:done.length, aov:done.length?Math.round(rev/done.length):0, rating:mine.rating};
  },
  render(){
    const r=Store.restaurant(this.restId);
    return `
    <div class="wrap page">
      <div class="section-t" style="margin-top:0">
        <div><h1>${r.name} <span class="badge ok">● Live</span></h1><p class="muted small">Partner dashboard · ${r.city}</p></div>
        <div class="row">
          ${['orders','menu','payouts'].map(t=>`<button class="chip" aria-pressed="${this.tab===t}" onclick="RestView.tab='${t}';App.render()">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}
        </div>
      </div>
      ${this.tab==='orders'?this.renderOrders():this.tab==='menu'?this.renderMenu():this.renderPayouts()}
    </div>`;
  },
  renderOrders(){
    const s=this.stats();
    return `
    <div class="stats" style="margin-bottom:18px">
      <div class="stat"><span class="l"><i data-lucide="wallet"></i> Revenue (delivered)</span><span class="v">${Store.fmt(s.rev)}</span><span class="d up">+12% vs last week</span></div>
      <div class="stat"><span class="l"><i data-lucide="package"></i> Orders</span><span class="v">${s.orders}</span><span class="d up">+3 today</span></div>
      <div class="stat"><span class="l"><i data-lucide="receipt"></i> Avg order value</span><span class="v">${Store.fmt(s.aov)}</span></div>
      <div class="stat"><span class="l"><i data-lucide="star"></i> Rating</span><span class="v">★ ${s.rating}</span></div>
    </div>
    <div class="kanban">
      ${this.cols.map(([st,label])=>`
        <div class="kcol"><h3>${label} <span>${this.byStatus(st).length}</span></h3>
        ${this.byStatus(st).map(o=>`
          <div class="kcard">
            <div class="row" style="justify-content:space-between"><strong>${o.id}</strong><span class="badge ${o.payment==='COD'?'warn':'info'}">${o.payment}</span></div>
            <p class="small muted">${o.customer} · ${o.items.reduce((a,i)=>a+i.qty,0)} items · ${Store.fmt(o.total)}</p>
            <p class="small muted">${o.items.map(i=>i.name+' ×'+i.qty).join(', ')}</p>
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
    return Object.entries(r.menu).map(([cat,items])=>`
      <h2 class="menu-cat">${cat}</h2>
      ${items.map(it=>`<div class="item-row ${it.available?'':'oos'}">
        <div class="item-emoji">${it.emoji}</div>
        <div class="grow"><strong>${it.name}</strong><div class="price">${Store.fmt(it.price)}</div></div>
        <button class="btn ${it.available?'btn-ghost':'btn-primary'} btn-sm" onclick="QuickBite.toggleItem('${r.id}','${it.id}')" aria-label="Toggle availability of ${it.name}">
          ${it.available?'Mark out of stock':'Back in stock'}</button></div>`).join('')}`).join('');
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