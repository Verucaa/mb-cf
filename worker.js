import moviebox from './moviebox.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // 1. Header CORS wajib untuk komunikasi Frontend -> Worker
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
    };

    // 2. Tangani Preflight OPTIONS dengan benar (Penyebab utama error JSON kosong)
    if (request.method === "OPTIONS") {
      return new Response(null, { 
        status: 204, // 204 No Content
        headers: corsHeaders 
      });
    }

    const action = url.searchParams.get('action');
    const q = url.searchParams.get('q');
    const id = url.searchParams.get('id');
    const path = url.searchParams.get('path');
    const se = url.searchParams.get('se');
    const ep = url.searchParams.get('ep');

    try {
      let data;
      
      // 3. Panggil API MovieBox berdasarkan action
      if (action === 'trending') {
        data = await moviebox.trending();
      } else if (action === 'search') {
        data = await moviebox.search(q);
      } else if (action === 'detail') {
        data = await moviebox.detailByPath(path);
      } else if (action === 'play') {
        data = await moviebox.playFull(id, se, ep, path);
      } else {
        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      // 4. Pastikan data tidak kosong
      if (!data) {
        throw new Error("API MovieBox mengembalikan data kosong.");
      }

      // 5. Kembalikan response JSON yang valid
      return new Response(JSON.stringify(data), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });

    } catch (error) {
      // 6. Tangkap semua error agar Worker tidak crash
      console.error("Worker Error:", error);
      return new Response(JSON.stringify({ 
        error: error.message || "Terjadi kesalahan internal pada server." 
      }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
  }
}
