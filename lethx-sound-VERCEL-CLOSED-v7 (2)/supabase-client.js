
(function(){
  function assertCfg(){
    if(!window.SUPABASE_URL || !window.SUPABASE_ANON_KEY){
      console.warn("Supabase config missing. Edit supabase-config.js");
      return false;
    }
    return true;
  }
  window.getSupabase = function(){
    if(!assertCfg()) return null;
    if(window.__supabase) return window.__supabase;
    if(!window.supabase || !window.supabase.createClient){
      console.error("Supabase JS not loaded");
      return null;
    }
    window.__supabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    return window.__supabase;
  }
})();
