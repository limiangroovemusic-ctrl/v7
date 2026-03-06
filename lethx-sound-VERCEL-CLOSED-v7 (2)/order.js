
(async function(){
  const form = document.querySelector("[data-order-lookup]");
  const result = document.querySelector("[data-order-result]");
  const errBox = document.querySelector("[data-order-error]");

  function setErr(msg){
    if(!errBox) return;
    errBox.style.display = msg ? "" : "none";
    errBox.textContent = msg || "";
  }
  function setResult(html){
    if(!result) return;
    result.style.display = html ? "" : "none";
    result.innerHTML = html || "";
  }

  async function lookup(code, email){
    setErr("");
    setResult("");
    const sb = window.getSupabase ? window.getSupabase() : null;
    if(!sb){
      setErr("Falta configuración de Supabase. Edita supabase-config.js");
      return;
    }
    try{
      const { data, error } = await sb.rpc("get_order_status", { p_code: code, p_email: email });
      if(error) throw error;
      if(!data || !data.length){
        setErr("No se encontró ningún pedido con ese código y email.");
        return;
      }
      const o = data[0];
      setResult(`
        <div class="meta">Pedido</div>
        <h2 style="margin-top:8px">Estado: <span style="color:rgba(169,255,87,.95)">${escapeHtml(o.status)}</span></h2>
        <div class="hr"></div>
        <div class="list">
          <div class="item"><div><b>Código</b><small class="mono">${escapeHtml(o.tracking_code)}</small></div></div>
          <div class="item"><div><b>Producto</b><small>${escapeHtml(o.item)}${o.size ? " · Talla: " + escapeHtml(o.size) : ""}</small></div></div>
          <div class="item"><div><b>Cantidad</b><small class="mono">${escapeHtml(o.qty)}</small></div></div>
          <div class="item"><div><b>Fecha</b><small class="mono">${escapeHtml(new Date(o.created_at).toISOString().slice(0,19).replace("T"," "))}</small></div></div>
        </div>
        <div class="note" style="margin-top:12px">Si necesitas cambios, contacta con el colectivo indicando tu código.</div>
      `);
    }catch(e){
      console.error(e);
      setErr("Error consultando el pedido. Revisa consola y políticas RLS / función RPC.");
    }
  }

  function escapeHtml(s){
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // Prefill from URL
  const url = new URL(window.location.href);
  const code = (url.searchParams.get("code") || "").trim();
  const email = (url.searchParams.get("email") || "").trim();
  if(code) document.querySelector("[name=code]").value = code;
  if(email) document.querySelector("[name=email]").value = email;
  if(code && email) lookup(code, email);

  if(form){
    form.addEventListener("submit", (e)=>{
      e.preventDefault();
      const fd = new FormData(form);
      const c = (fd.get("code")||"").trim().toUpperCase();
      const em = (fd.get("email")||"").trim();
      if(!c || !em){ setErr("Introduce código y email."); return; }
      lookup(c, em);
    });
  }
})();
