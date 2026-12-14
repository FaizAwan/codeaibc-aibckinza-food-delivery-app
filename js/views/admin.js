// Super Admin Panel view
const AdminView = {
  tab:'overview',
  kpis(){
    const os=Store.state.orders;
    const gmv=os.reduce((s,o)=>s+o.total,0);
    const delivered=os.filter(o=>o.status==='delivered');
    const avg=delivered.length? Math.round(delivered.reduce((s,o)=>s+38,0)/delivered.length):0;
    return {gmv,orders:os.length,riders:Store.state.riders.filter(r=>r.online).length,
      restaurants:Store.state.restaurants.filter(r=>r.status==='Open').length,avg};
  },
  render(){
    return `
    <div class="wrap page">
      <div class="section-t" style="margin-top:0">
        <div><h1>Super Admin</h1><p class="muted small">QuickBite operations · Pakistan</p></div>
        <div class="row">${['overview','restaurants','riders','ledger'].map(t=>`
          <button class="chip" aria-pressed="${this.tab===t}" onclick="AdminView.tab='${t}';App.render()">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</div>
      </div>
      ${this['render_'+this.tab]()}
    </div>`;
  },
  render_overview(){
    const k=this.kpis();
    const counts=['placed','accepted','preparing','ready','assigned','picked_up','delivered'].map(s=>Store.state.orders.filter(o=>o.status===s).length);
    const max=Math.max(...counts,1);
    return `
    <div class="stats" style="margin-bottom:18px">
      <div class="stat"><span class="l"><i data-lucide="trending-up"></i> GMV</span><span class="v hero-num">${Store.fmt(k.gmv)}</span><span class="d up">▲ 18% this week</span></div>
      <div class="stat"><span class="l"><i data-lucide="package"></i> Orders</span><span class="v">${k.orders}</span><span class="d up">▲ 6%</span></div>
      <div class="stat"><span class="l"><i data-lucide="bike"></i> Active riders</span><span class="v">${k.riders}</span></div>
      <div class="stat"><span class="l"><i data-lucide="store"></i> Open restaurants</span><span class="v">${k.restaurants}</span></div>
      <div class="stat"><span class="l"><i data-lucide="clock"></i> Avg delivery</span><span class="v">${k.avg||32} min</span></div>
    </div>
    <div class="section-t"><h2>Live operations map</h2><span class="badge ok">Redis geo · live</span></div>
    <div class="map-box" style="height:260px" role="img" aria-label="Map of active riders and orders">
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 15 H100 M0 32 H100 M0 48 H100 M20 0 V60 M45 0 V60 M70 0 V60 M90 0 V60" stroke="#232a3a" stroke-width=".4"/>
        ${Store.state.riders.filter(r=>r.online).map((r,i)=>`<g><circle cx="${12+i*22}" cy="${18+(i%3)*14}" r="3" fill="var(--accent)"/><text x="${12+i*22}" y="${14+(i%3)*14}" fill="#9aa3b5" font-size="2.6" text-anchor="middle">${r.name.split(' ')[0]}</text></g>`).join('')}
        ${Store.state.orders.filter(o=>['placed','preparing','ready','picked_up'].includes(o.status)).slice(0,5).map((o,i)=>`<circle cx="${25+i*14}" cy="${44-(i%3)*8}" r="2.4" fill="var(--primary)"/>`).join('')}
      </svg>
    </div>
    <div class="section-t"><h2>Order funnel</h2></div>
    <div class="card">${['placed','accepted','preparing','ready','assigned','picked_up','delivered'].map((s,i)=>`
      <div class="row" style="margin-bottom:8px"><span class="small muted" style="width:110px">${s.replace('_',' ')}</span>
        <div style="flex:1;height:10px;background:var(--surface2);border-radius:99px;overflow:hidden">
          <div style="width:${counts[i]/max*100}%;height:100%;background:var(--primary);border-radius:99px;transition:width .4s"></div></div>
        <strong class="small">${counts[i]}</strong></div>`).join('')}</div>`;
  },
  render_restaurants(){
    return `<div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Restaurant</th><th scope="col">City</th><th scope="col">Rating</th><th scope="col">Commission</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
      <tbody>${Store.state.restaurants.map(r=>`<tr><td>${CUISINES[r.cuisine].icon} ${r.name}</td><td>${r.city}</td><td>★ ${r.rating}</td>
        <td>${r.commissionPct}%</td><td><span class="badge ${r.status==='Open'?'ok':'err'}">${r.status}</span></td>
        <td><button class="btn ${r.status==='Open'?'btn-danger':'btn-primary'} btn-sm" onclick="QuickBite.toggleRest('${r.id}')">${r.status==='Open'?'Suspend':'Approve'}</button></td></tr>`).join('')}</tbody>
    </table></div>`;
  },
  render_riders(){
    return `<div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Rider</th><th scope="col">City</th><th scope="col">Bike</th><th scope="col">Trips</th><th scope="col">Rating</th><th scope="col">Docs</th><th scope="col">Status</th></tr></thead>
      <tbody>${Store.state.riders.map(r=>`<tr><td>${r.name}</td><td>${r.city}</td><td>${r.bike}</td><td>${r.trips}</td><td>★ ${r.rating}</td>
        <td><span class="badge ok">Verified</span></td>
        <td><span class="badge ${r.online?'ok':''}">${r.online?'Online':'Offline'}</span>
        <button class="btn btn-ghost btn-sm" onclick="QuickBite.toggleRider('${r.id}')">${r.online?'Set offline':'Set online'}</button></td></tr>`).join('')}</tbody>
    </table></div>`;
  },
  render_ledger(){
    return `
    <div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Payment</th><th scope="col">Amount</th><th scope="col">Status</th></tr></thead>
      <tbody>${Store.state.orders.map(o=>`<tr><td>${o.id}</td><td>${o.customer}</td><td>${o.payment}</td><td>${Store.fmt(o.total)}</td>
        <td><span class="badge ${o.status==='delivered'?'ok':o.status==='rejected'?'err':'warn'}">${o.status.replace('_',' ')}</span></td></tr>`).join('')}</tbody>
    </table></div>
    <div class="section-t"><h2>Audit log</h2></div>
    <div class="card">${Store.state.audit.length? Store.state.audit.map(a=>`<p class="small muted">${new Date(a.t).toLocaleTimeString()} — <strong style="color:var(--text)">${a.action}</strong> ${a.detail}</p>`).join('') : '<p class="small muted">No actions logged yet in this session.</p>'}</div>`;
  }
};