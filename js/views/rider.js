// Rider app view (Bilal Ahmed, rd1)
const RiderView = {
  activeJob:null, offerTimer:null, offerLeft:0,
  me(){ return Store.rider('rd1'); },
  offers(){ return Object.entries(Store.state.riderOffers).filter(([id])=>{ const o=Store.order(id); return o&&o.restaurantId==='r1'; }); },
  job(){ return Store.state.orders.find(o=>o.riderId==='rd1'&&['assigned','picked_up'].includes(o.status)); },
  history(){ return Store.state.orders.filter(o=>o.riderId==='rd1'&&o.status==='delivered'); },
  render(){
    const me=this.me(), job=this.job();
    return `
    <div class="wrap page" style="max-width:640px">
      <div class="section-t" style="margin-top:0"><div><h1>Rider app</h1><p class="muted small">${me.name} · ${me.bike} · ★ ${me.rating}</p></div></div>
      <button class="big-toggle ${me.online?'on':''}" onclick="QuickBite.toggleOnline()" aria-pressed="${me.online}">
        <i data-lucide="${me.online?'zap':'zap-off'}"></i> ${me.online?'You are ONLINE — receiving offers':'You are OFFLINE — tap to go online'}
      </button>
      ${me.online? this.renderOffers()+ (job?this.renderJob(job):'') : '<div class="empty card" style="margin-top:14px"><div class="big">😴</div><p>Go online to receive delivery offers.</p></div>'}
      <h2 class="menu-cat">Earnings this week</h2>
      <div class="stats">
        <div class="stat"><span class="l">Today</span><span class="v">${Store.fmt(me.earnings%1000+320)}</span></div>
        <div class="stat"><span class="l">Trips completed</span><span class="v">${me.trips}</span></div>
        <div class="stat"><span class="l">Wallet balance</span><span class="v" style="color:var(--success)">${Store.fmt(me.earnings)}</span></div>
      </div>
      <h2 class="menu-cat">Completed deliveries</h2>
      ${this.history().length? `<div class="tbl-wrap"><table>
        <thead><tr><th scope="col">Order</th><th scope="col">Total</th><th scope="col">Payout</th></tr></thead>
        <tbody>${this.history().map(o=>`<tr><td>${o.id}</td><td>${Store.fmt(o.total)}</td><td>${Store.fmt(o.riderPayout||180)}</td></tr>`).join('')}</tbody></table></div>`
      :'<p class="muted small">No completed trips yet — accept an offer to start earning.</p>'}
    </div>`;
  },
  renderOffers(){
    const offs=this.offers(); if(!offs.length) return '';
    return offs.map(([id,off])=>{
      const o=Store.order(id), r=Store.restaurant(o.restaurantId);
      return `<div class="offer" style="margin-top:14px" role="alert">
        <div class="row" style="justify-content:space-between"><strong>New delivery offer</strong><span class="countdown" id="cd">${this.offerLeft||30}s</span></div>
        <p class="small muted" style="margin:6px 0">Pickup: ${r.name} (${r.city}) → Drop: ${o.address}</p>
        <div class="row"><span class="badge info">Payout ${Store.fmt(off.payout)}</span><span class="badge">~4.2 km</span></div>
        <div class="row" style="margin-top:12px">
          <button class="btn btn-primary" style="flex:1" onclick="QuickBite.acceptOffer('${id}')">Accept</button>
          <button class="btn btn-ghost" style="flex:1" onclick="QuickBite.declineOffer('${id}')">Decline</button></div>
      </div>`;
    }).join('');
  },
  renderJob(o){
    const r=Store.restaurant(o.restaurantId);
    return `<div class="card" style="margin-top:14px;border-color:var(--primary)">
      <div class="row" style="justify-content:space-between"><strong>Active job · ${o.id}</strong><span class="badge warn">${o.status.replace('_',' ')}</span></div>
      <p class="small muted" style="margin:8px 0">💵 Cash to collect: ${o.payment==='COD'?Store.fmt(o.total):'— (prepaid)'}</p>
      <div class="divider"></div>
      <p class="small"><strong>Pickup:</strong> ${r.name}, ${r.city}</p>
      <p class="small"><strong>Drop:</strong> ${o.address}</p>
      <p class="small muted">Customer OTP: ${o.otp} (ask customer to confirm)</p>
      <div class="row" style="margin-top:12px">
        ${o.status==='assigned'?`<button class="btn btn-primary btn-block" onclick="QuickBite.advance('${o.id}','picked_up')">Mark picked up</button>`:''}
        ${o.status==='picked_up'?`<div class="field" style="flex:1"><label for="otp">Enter customer OTP to complete</label>
          <div class="row"><input id="otp" inputmode="numeric" maxlength="4" placeholder="4-digit OTP" style="flex:1">
          <button class="btn btn-primary btn-sm" onclick="QuickBite.completeDelivery('${o.id}')">Deliver</button></div></div>`:''}
      </div></div>`;
  }
};