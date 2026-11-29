import moviebox from './moviebox.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const action = url.searchParams.get('action');
    const q = url.searchParams.get('q');
    const id = url.searchParams.get('id');
    const path = url.searchParams.get('path');
    const se = url.searchParams.get('se');
    const ep = url.searchParams.get('ep');

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,HEAD,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

    try {
      let data;
      if (action === 'trending') data = await moviebox.trending();
      else if (action === 'search') data = await moviebox.search(q);
      else if (action === 'detail') data = await moviebox.detailByPath(path);
      else if (action === 'play') data = await moviebox.playFull(id, se, ep, path);
      else data = { error: 'Invalid action' };

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), { 
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }
  }
}
