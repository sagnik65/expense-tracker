(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = "spendwise_transactions_v2";
  const OLD_KEY = "transactions";
  const BUDGET_KEY = "spendwise_monthly_budget";
  const categories = {
    expense: ["Food & Dining","Transport","Shopping","Bills & Utilities","Entertainment","Health","Education","Travel","Groceries","Other"],
    income: ["Salary","Freelance","Business","Investment","Gift","Other"]
  };
  const categoryIcons = {"Food & Dining":"🍜","Transport":"🚕","Shopping":"🛍","Bills & Utilities":"💡","Entertainment":"🎬","Health":"💊","Education":"📚","Travel":"✈️","Groceries":"🛒","Other":"✳","Salary":"💼","Freelance":"💻","Business":"🏢","Investment":"📈","Gift":"🎁"};
  const palette = ["#a995ff","#53d6a2","#ff9b78","#78a7ff","#f5c76a","#ed83ba","#64c8d8","#b1c27a","#ff7d89","#9babc4"];
  const money = new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2});
  const dateFmt = new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric"});
  const monthKey = (date) => date.slice(0,7);
  const today = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0,10); };
  let transactions = loadTransactions();
  let selectedKind = "expense";
  let monthlyBudget = Number(localStorage.getItem(BUDGET_KEY)) || 10000;
  let showAll = false;

  function loadTransactions(){
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      if(current) return normalize(JSON.parse(current));
      const legacy = localStorage.getItem(OLD_KEY);
      if(legacy) {
        const old = JSON.parse(legacy);
        const migrated = normalize(old.map(t=>({id:String(t.id),title:t.text,amount:Number(t.amount),date:today(),category:Number(t.amount)<0?"Other":"Other",method:"Other"})));
        localStorage.setItem(STORAGE_KEY,JSON.stringify(migrated));
        return migrated;
      }
    } catch(e){ console.warn("Could not read saved transactions",e); }
    return [];
  }
  function normalize(items){
    if(!Array.isArray(items)) return [];
    return items.filter(t=>t && Number.isFinite(Number(t.amount))).map(t=>({
      id:String(t.id ?? makeId()),title:String(t.title ?? t.text ?? "Transaction"),
      amount:Math.abs(Number(t.amount))*(Number(t.amount)<0?-1:1),
      date:/^\d{4}-\d{2}-\d{2}$/.test(t.date||"")?t.date:today(),
      category:String(t.category||"Other"),method:String(t.method||"Other")
    }));
  }
  function makeId(){return (crypto.randomUUID ? crypto.randomUUID() : Date.now()+"-"+Math.random().toString(16).slice(2));}
  function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(transactions));}
  function sum(items){return items.reduce((total,t)=>total+t.amount,0);}
  function thisMonth(){return transactions.filter(t=>monthKey(t.date)===monthKey(today()));}
  function formatDate(value){const d=new Date(value+"T12:00:00");return dateFmt.format(d);}
  function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2300);}

  function renderSummary(){
    const income=sum(transactions.filter(t=>t.amount>0));
    const expense=-sum(transactions.filter(t=>t.amount<0));
    const monthly=thisMonth();
    const monthIncome=sum(monthly.filter(t=>t.amount>0));
    const monthExpense=-sum(monthly.filter(t=>t.amount<0));
    $("balance").textContent=money.format(sum(transactions));
    $("income").textContent=money.format(income);
    $("expense").textContent=money.format(expense);
    $("savings").textContent=money.format(monthIncome-monthExpense);
    $("savings-caption").textContent=monthIncome+monthExpense===0?"No activity this month":monthIncome>=monthExpense?"You're saving this month":"Expenses are higher this month";
  }
  function renderBudget(){
    const spent=-sum(thisMonth().filter(t=>t.amount<0));
    const percent=monthlyBudget>0?spent/monthlyBudget*100:0;
    $("budget-spent").textContent=money.format(spent);
    $("budget-limit").textContent="of "+money.format(monthlyBudget);
    $("budget-progress").style.width=Math.min(percent,100)+"%";
    $("budget-progress").classList.toggle("over",percent>100);
    $("budget-percent").textContent=Math.round(percent)+"% used";
    $("budget-remaining").textContent=percent>100?money.format(spent-monthlyBudget)+" over":money.format(monthlyBudget-spent)+" left";
    $("budget-message").textContent=percent>100?"You've crossed your monthly budget. Review your recent spending.":percent>=80?"You're getting close to your limit. Keep an eye on the rest of the month.":"You're within your monthly spending limit. Keep it up!";
  }
  function renderCashflow(){
    const now=new Date();const months=[];
    for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");const items=transactions.filter(t=>monthKey(t.date)===key);months.push({label:d.toLocaleDateString("en-IN",{month:"short"}),income:sum(items.filter(t=>t.amount>0)),expense:-sum(items.filter(t=>t.amount<0))});}
    const max=Math.max(1,...months.flatMap(m=>[m.income,m.expense]));
    $("cashflow-chart").innerHTML=months.map(m=>'<div class="month-column"><div class="bar income-bar" title="Income: '+money.format(m.income)+'" style="height:'+Math.max(m.income/max*100,m.income?3:0)+'%"></div><div class="bar expense-bar" title="Expenses: '+money.format(m.expense)+'" style="height:'+Math.max(m.expense/max*100,m.expense?3:0)+'%"></div><span class="month-label">'+m.label+'</span></div>').join("");
  }
  function renderCategories(){
    const totals={};thisMonth().filter(t=>t.amount<0).forEach(t=>totals[t.category]=(totals[t.category]||0)+Math.abs(t.amount));
    const entries=Object.entries(totals).sort((a,b)=>b[1]-a[1]);const total=entries.reduce((a,e)=>a+e[1],0);
    $("category-total").textContent=money.format(total);
    if(!entries.length){$("category-chart").style.background="conic-gradient(#303c55 0 100%)";$("category-legend").innerHTML='<div class="empty-small">Your category breakdown will appear here.</div>';return;}
    let start=0;const segments=entries.map(([name,value],i)=>{const end=start+value/total*100;const segment=palette[i%palette.length]+" "+start+"% "+end+"%";start=end;return segment;});
    $("category-chart").style.background="conic-gradient("+segments.join(",")+")";
    $("category-legend").innerHTML=entries.slice(0,6).map(([name,value],i)=>'<div class="category-item"><i style="background:'+palette[i%palette.length]+'"></i><span>'+escapeHTML(name)+'</span><strong>'+money.format(value)+'</strong></div>').join("");
  }
  function renderMonthOptions(){
    const select=$("month-filter");const old=select.value;
    const months=[...new Set(transactions.map(t=>monthKey(t.date)))].sort().reverse();
    select.innerHTML='<option value="all">All time</option>'+months.map(m=>'<option value="'+m+'">'+new Date(m+"-02").toLocaleDateString("en-IN",{month:"long",year:"numeric"})+'</option>').join("");
    if(months.includes(old))select.value=old;
  }
  function renderTransactions(){
    const query=$("search").value.trim().toLowerCase();const type=$("type-filter").value;const month=$("month-filter").value;
    const filtered=transactions.filter(t=>(!query||(t.title+" "+t.category+" "+t.method).toLowerCase().includes(query))&&(type==="all"||(type==="income"?t.amount>0:t.amount<0))&&(month==="all"||monthKey(t.date)===month)).sort((a,b)=>b.date.localeCompare(a.date));
    const visible=showAll?filtered:filtered.slice(0,7);
    if(!visible.length){$("transaction-list").innerHTML='<div class="empty-state"><span>⌕</span><strong>No matching transactions</strong><p>Try changing your search or add a transaction.</p></div>';}
    else $("transaction-list").innerHTML=visible.map(t=>'<div class="transaction-row"><div class="transaction-icon '+(t.amount>0?"income":"")+'">'+(categoryIcons[t.category]||"✳")+'</div><div class="transaction-info"><strong>'+escapeHTML(t.title)+'</strong><small>'+escapeHTML(t.category)+' · '+formatDate(t.date)+' · '+escapeHTML(t.method)+'</small></div><div class="transaction-amount '+(t.amount>0?"positive":"negative")+'">'+(t.amount>0?"+":"−")+money.format(Math.abs(t.amount))+'</div><div class="row-actions"><button data-edit="'+escapeHTML(t.id)+'" aria-label="Edit '+escapeHTML(t.title)+'" title="Edit">✎</button><button data-delete="'+escapeHTML(t.id)+'" aria-label="Delete '+escapeHTML(t.title)+'" title="Delete">×</button></div></div>').join("");
    $("list-footer").textContent=filtered.length?("Showing "+visible.length+" of "+filtered.length+" transactions"):"";
    $("view-all").textContent=showAll?"Show less ↑":"View all ↗";
  }
  function render(){renderSummary();renderBudget();renderCashflow();renderCategories();renderMonthOptions();renderTransactions();}
  function fillCategories(kind,selected){$("transaction-category").innerHTML=categories[kind].map(c=>'<option value="'+c+'">'+c+'</option>').join("");if(selected&&categories[kind].includes(selected))$("transaction-category").value=selected;}
  function setKind(kind){selectedKind=kind;document.querySelectorAll(".type-option").forEach(b=>b.classList.toggle("active",b.dataset.kind===kind));fillCategories(kind);}
  function openTransaction(t){
    $("transaction-form").reset();$("form-error").textContent="";
    $("transaction-id").value=t?.id||"";$("modal-title").textContent=t?"Edit transaction":"Add transaction";
    setKind(t&&t.amount>0?"income":"expense");
    $("transaction-title").value=t?.title||"";$("transaction-amount").value=t?Math.abs(t.amount):"";
    $("transaction-date").value=t?.date||today();$("transaction-method").value=t?.method||"UPI";
    if(t)fillCategories(selectedKind,t.category);
    $("transaction-modal").showModal();
    setTimeout(()=>$("transaction-title").focus(),80);
  }
  document.querySelectorAll(".type-option").forEach(b=>b.addEventListener("click",()=>setKind(b.dataset.kind)));
  $("open-add").addEventListener("click",()=>openTransaction());
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$("transaction-modal").close()));
  $("transaction-modal").addEventListener("click",e=>{if(e.target===$("transaction-modal"))$("transaction-modal").close();});
  $("transaction-form").addEventListener("submit",e=>{
    e.preventDefault();const title=$("transaction-title").value.trim();const amount=Number($("transaction-amount").value);const date=$("transaction-date").value;
    if(!title||!Number.isFinite(amount)||amount<=0||!date){$("form-error").textContent="Please enter a description, valid amount and date.";return;}
    const id=$("transaction-id").value;const item={id:id||makeId(),title,amount:selectedKind==="expense"?-amount:amount,date,category:$("transaction-category").value,method:$("transaction-method").value};
    if(id)transactions=transactions.map(t=>t.id===id?item:t);else transactions.push(item);
    save();$("transaction-modal").close();render();toast(id?"Transaction updated":"Transaction added");
  });
  $("transaction-list").addEventListener("click",e=>{
    const edit=e.target.closest("[data-edit]");const del=e.target.closest("[data-delete]");
    if(edit){const t=transactions.find(x=>x.id===edit.dataset.edit);if(t)openTransaction(t);}
    if(del){const t=transactions.find(x=>x.id===del.dataset.delete);if(t&&confirm('Delete "'+t.title+'"? This cannot be undone.')){transactions=transactions.filter(x=>x.id!==t.id);save();render();toast("Transaction deleted");}}
  });
  $("search").addEventListener("input",()=>{showAll=true;renderTransactions();});
  $("type-filter").addEventListener("change",renderTransactions);
  $("month-filter").addEventListener("change",renderTransactions);
  $("view-all").addEventListener("click",e=>{e.preventDefault();showAll=!showAll;renderTransactions();});
  $("edit-budget").addEventListener("click",()=>{$("budget-input").value=monthlyBudget;$("budget-modal").showModal();});
  document.querySelectorAll("[data-budget-close]").forEach(b=>b.addEventListener("click",()=>$("budget-modal").close()));
  $("budget-form").addEventListener("submit",e=>{e.preventDefault();const n=Number($("budget-input").value);if(!Number.isFinite(n)||n<=0)return;monthlyBudget=n;localStorage.setItem(BUDGET_KEY,String(n));$("budget-modal").close();renderBudget();toast("Monthly budget saved");});
  $("export-btn").addEventListener("click",()=>{
    if(!transactions.length){toast("No transactions to export yet");return;}
    const rows=[["Description","Type","Amount (INR)","Category","Date","Payment method"],...transactions.map(t=>[t.title,t.amount>0?"Income":"Expense",Math.abs(t.amount).toFixed(2),t.category,t.date,t.method])];
    const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="spendwise-transactions-"+today()+".csv";a.click();URL.revokeObjectURL(url);toast("CSV exported");
  });
  $("today-label").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).toUpperCase();
  render();
})();
  // Install Spendwise as an app on supported mobile and desktop browsers.
  let deferredInstallPrompt = null;
  const installButton = $("install-app");
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (installButton) installButton.textContent = "↓ Install app";
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (installButton) installButton.textContent = "✓ Installed";
    toast("Spendwise is installed on your device");
  });
  if (installButton) installButton.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === "accepted") installButton.textContent = "✓ Installed";
      deferredInstallPrompt = null;
      return;
    }
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isIOS) {
      alert("To install Spendwise on your iPhone or iPad:\n\n1. Open this page in Safari.\n2. Tap the Share button.\n3. Choose 'Add to Home Screen'.\n4. Tap Add.\n\nYou can then open Spendwise like a regular app.");
    } else if (window.matchMedia("(display-mode: standalone)").matches) {
      toast("Spendwise is already running as an app");
    } else {
      alert("To install Spendwise:\n\nOpen your browser menu (⋮) and choose 'Install app' or 'Add to Home screen'.");
    }
  });
