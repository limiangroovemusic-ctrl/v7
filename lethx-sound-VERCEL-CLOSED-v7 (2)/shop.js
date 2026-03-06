
(function(){
  const ORDERS_TABLE = "orders";

  function $ (sel){ return document.querySelector(sel); }
  function trackingCode(){
    // readable code like LTX-AB12CD
    const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s='';
    for(let i=0;i<6;i++) s+=alphabet[Math.floor(Math.random()*alphabet.length)];
    return 'LTX-' + s;
  }

  function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  async function ensureSupabase(){
    const sb = window.getSupabase ? window.getSupabase() : null;
    if(!sb){
      alert("Falta configuración de Supabase. Edita supabase-config.js");
      throw new Error("Supabase missing");
    }
    return sb;
  }

  // --- Store preorder ---
  const preorder = document.querySelector("[data-preorder-form]");
  if(preorder){
    preorder.addEventListener("submit", async (e)=>{
      e.preventDefault();
      const fd = new FormData(preorder);
      const item = fd.get("item");
      const qty = parseInt(fd.get("qty") || "1", 10);
      const size = fd.get("size") || null;
      const name = (fd.get("name") || "").trim();
      const email = (fd.get("email") || "").trim();
      const phone = (fd.get("phone") || "").trim() || null;
      const note = (fd.get("note") || "").trim() || null;

      if(!item || !name || !email){
        alert("Completa producto, nombre y email.");
        return;
      }

      try{
        const sb = await ensureSupabase();
        const code = trackingCode();
        const { error } = await sb.from(ORDERS_TABLE).insert([{
          tracking_code: code,
          item, qty, size, name, email, phone, note, status: "NEW"
        }]);
        if(error) throw error;
        preorder.reset();
        alert("✅ Preorder enviado. Tu código de seguimiento es: " + code + "\n\nGuárdalo para consultar el estado.");
        // show inline box if exists
        const box = document.querySelector("[data-tracking-box]");
        if(box){
          box.style.display = "";
          box.querySelector("[data-tracking-code]").textContent = code;
          const link = box.querySelector("[data-tracking-link]");
          if(link) link.href = "order.html?code=" + encodeURIComponent(code) + "&email=" + encodeURIComponent(email);
        }
      }catch(err){
        console.error(err);
        alert("❌ Error enviando preorder. Revisa consola y configuración.");
      }
    });
  }

  // --- Admin auth + list orders ---
  if(document.body && document.body.hasAttribute("data-page-admin")){
    const loginWrap = document.querySelector("[data-login-wrap]");
    const adminWrap = document.querySelector("[data-admin-wrap]");
    const loginForm = document.querySelector("[data-admin-login]");
    const logoutBtn = document.querySelector("[data-admin-logout]");
    const tbody = document.querySelector("[data-orders-body]");
    const empty = document.querySelector("[data-orders-empty]");

    function showLogin(){
      if(loginWrap) loginWrap.style.display="";
      if(adminWrap) adminWrap.style.display="none";
    }
    function showAdmin(){
      if(loginWrap) loginWrap.style.display="none";
      if(adminWrap) adminWrap.style.display="";
    }

    async function loadAndRender(){
      const sb = await ensureSupabase();
      // ensure session exists
      const { data: { session } } = await sb.auth.getSession();
      if(!session){
        showLogin(); return;
      }
      showAdmin();
      const { data, error } = await sb.from(ORDERS_TABLE).select("*").order("created_at", { ascending: false }).limit(500);
      if(error){
        console.error(error);
        alert("No se pudieron cargar pedidos. ¿Políticas RLS correctas?");
        return;
      }
      tbody.innerHTML="";
      if(!data || !data.length){
        if(empty) empty.style.display="";
        return;
      }
      if(empty) empty.style.display="none";
      data.forEach(o=>{
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="mono">${esc(new Date(o.created_at).toISOString().slice(0,19).replace('T',' '))}</td>
          <td>${esc(o.item)}${o.size ? `<div class="muted2">Talla: ${esc(o.size)}</div>` : ""}</td>
          <td class="mono">${esc(o.qty)}</td>
          <td>${esc(o.name)}</td>
          <td class="mono">${esc(o.email)}</td>
          <td class="mono">${esc(o.phone || "")}</td>
          <td class="mono">${esc(o.status || "NEW")}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    if(loginForm){
      loginForm.addEventListener("submit", async (e)=>{
        e.preventDefault();
        const fd = new FormData(loginForm);
        const email = (fd.get("username")||"").trim(); // now email
        const password = (fd.get("password")||"").trim();
        try{
          const sb = await ensureSupabase();
          const { error } = await sb.auth.signInWithPassword({ email, password });
          if(error) throw error;
          await loadAndRender();
        }catch(err){
          console.error(err);
          alert("Login incorrecto o error de configuración.");
        }
      });
    }

    if(logoutBtn){
      logoutBtn.addEventListener("click", async ()=>{
        try{
          const sb = await ensureSupabase();
          await sb.auth.signOut();
        }catch(e){}
        showLogin();
      });
    }

    // export CSV
    const exportBtn = document.querySelector("[data-export-csv]");
    if(exportBtn){
      exportBtn.addEventListener("click", async ()=>{
        try{
          const sb = await ensureSupabase();
          const { data, error } = await sb.from(ORDERS_TABLE).select("*").order("created_at", { ascending: false }).limit(2000);
          if(error) throw error;
          const rows = [["created_at","item","qty","size","name","email","phone","note","status"]].concat(
            (data||[]).map(o => [o.created_at,o.item,o.qty,o.size,o.name,o.email,o.phone,o.note,o.status])
          );
          const csv = rows.map(r => r.map(x => `"${String(x??"").replace(/"/g,'""')}"`).join(",")).join("\n");
          const blob = new Blob([csv], {type:"text/csv;charset=utf-8"});
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href=url; a.download="lethx-orders.csv";
          document.body.appendChild(a); a.click(); a.remove();
          URL.revokeObjectURL(url);
        }catch(err){
          console.error(err);
          alert("No se pudo exportar. Revisa permisos/RLS.");
        }
      });
    }

    // init
    (async ()=>{
      try{
        const sb = await ensureSupabase();
        // keep UI in sync on auth changes
        sb.auth.onAuthStateChange(() => loadAndRender());
        await loadAndRender();
      }catch(e){
        showLogin();
      }
    })();
  }
})();
