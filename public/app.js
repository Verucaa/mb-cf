// === KONFIGURASI ===
// Jika pakai VERCEL, gunakan: const API_BASE = '/api/proxy';
// Jika pakai CLOUDFLARE WORKER, gunakan URL worker Anda:
const API_BASE = 'https://mb-cf.veru.workers.dev'; // <--- SESUAIKAN DENGAN URL ANDA

// === HELPER: Safe Fetch JSON ===
// Mencegah error "Unexpected end of JSON input" jika server membalas kosong
async function safeFetchJSON(url) {
    try {
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        const text = await response.text();
        
        if (!text || text.trim() === '') {
            throw new Error("Response dari server kosong (Empty body).");
        }

        return JSON.parse(text);
    } catch (error) {
        console.error("Fetch Error:", error);
        throw error; 
    }
}

// === 1. LAZY LOADING & FETCH TRENDING ===
async function loadTrending() {
    const grid = document.getElementById('movieGrid');
    const loader = document.getElementById('loader');
    if (loader) loader.innerText = "Memuat film...";
    grid.innerHTML = '';
    
    try {
        const data = await safeFetchJSON(`${API_BASE}?action=trending`);
        
        // Ekstrak array film dari berbagai kemungkinan struktur API
        const movies = data.subjectList || data.items || data.list || (Array.isArray(data) ? data : []);
        
        if(movies.length === 0) throw new Error("Tidak ada film yang tersedia.");

        renderMovies(movies);

    } catch (error) {
        grid.innerHTML = `<div class="loader" style="color: #ff6b6b;">Gagal memuat film: ${error.message}</div>`;
    }
}

// === 2. PENCARIAN ===
async function searchMovie() {
    const q = document.getElementById('searchInput').value.trim();
    if(!q) return loadTrending();
    
    const grid = document.getElementById('movieGrid');
    grid.innerHTML = '<div id="loader" class="loader">Mencari...</div>';
    
    try {
        const data = await safeFetchJSON(`${API_BASE}?action=search&q=${encodeURIComponent(q)}`);
        const movies = data.subjectList || data.items || (Array.isArray(data) ? data : []);
        
        grid.innerHTML = '';
        if(movies.length === 0) return grid.innerHTML = '<p style="text-align:center;width:100%;color:#F7F7FF;">Film tidak ditemukan.</p>';
        
        renderMovies(movies);
    } catch (e) {
        grid.innerHTML = `<p style="text-align:center;width:100%;color:#ff6b6b;">${e.message}</p>`;
    }
}

// === 3. RENDER MOVIE CARDS (Dengan Intersection Observer) ===
function renderMovies(movies) {
    const grid = document.getElementById('movieGrid');
    grid.innerHTML = '';
    
    // Setup Lazy Loading Observer
    const imgObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if(entry.isIntersecting) {
                const img = entry.target;
                if (img.dataset.src) {
                    img.src = img.dataset.src;
                    obs.unobserve(img);
                }
            }
        });
    }, { rootMargin: "200px" });

    movies.forEach(movie => {
        const s = movie.subject || movie;
        const card = document.createElement('div');
        card.className = 'movie-card';
        card.onclick = () => openMovie(s);
        
        const defaultCover = 'https://via.placeholder.com/300x450/27187E/F7F7FF?text=17XXI';
        const coverUrl = s.cover?.url || defaultCover;

        card.innerHTML = `
            <img data-src="${coverUrl}" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="${s.title}">
            <div class="movie-info">
                <h3>${s.title || 'Tanpa Judul'}</h3>
                <p>${s.releaseDate || 'N/A'} • ⭐ ${s.imdbRatingValue || 'N/A'}</p>
            </div>
        `;
        grid.appendChild(card);
        imgObserver.observe(card.querySelector('img'));
    });
}

// === 4. BUKA MODAL & AMBIL STREAM ===
async function openMovie(movie) {
    document.getElementById('playerModal').classList.remove('hidden');
    document.getElementById('movieTitle').innerText = movie.title || 'Memuat...';
    document.getElementById('videoPlayer').src = '';
    document.getElementById('serverList').innerHTML = '<p style="color: #F7F7FF;">Memuat server...</p>';

    try {
        const id = movie.subjectId || movie.id;
        const path = movie.detailPath;
        
        // Ambil data stream. Default se=0, ep=0 (Film)
        const data = await safeFetchJSON(`${API_BASE}?action=play&id=${id}&se=0&ep=0&path=${encodeURIComponent(path)}`);
        
        const streams = data.streams || data.data?.streams || [];
        const serverList = document.getElementById('serverList');
        serverList.innerHTML = '';

        if(streams.length === 0) {
            serverList.innerHTML = '<p style="color: #F7F7FF;">Server streaming tidak tersedia.</p>';
            return;
        }

        streams.forEach(stream => {
            if(!stream.url) return;
            const btn = document.createElement('button');
            btn.className = 'server-btn';
            btn.innerText = `Server ${stream.resolutions || stream.format || 'HD'}`;
            btn.onclick = () => playVideo(stream.url);
            serverList.appendChild(btn);
        });

        // Auto-play server pertama
        playVideo(streams[0].url);

    } catch (e) {
        document.getElementById('serverList').innerHTML = `<p style="color: #ff6b6b;">Error: ${e.message}</p>`;
    }
}

// === 5. HLS VIDEO PLAYER ===
function playVideo(url) {
    const video = document.getElementById('videoPlayer');
    
    // Hapus instance HLS sebelumnya jika ada
    if (window.currentHls) {
        window.currentHls.destroy();
    }

    if (typeof Hls !== 'undefined' && Hls.isSupported() && url.includes('.m3u8')) {
        const hls = new Hls();
        hls.loadSource(url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => video.play());
        window.currentHls = hls;
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url;
        video.play();
    } else {
        video.src = url;
        video.play();
    }
}

// === 6. TUTUP PLAYER ===
function closePlayer() {
    document.getElementById('playerModal').classList.add('hidden');
    const video = document.getElementById('videoPlayer');
    video.pause();
    video.src = '';
    if (window.currentHls) {
        window.currentHls.destroy();
        window.currentHls = null;
    }
}

// === INISIALISASI ===
document.addEventListener('DOMContentLoaded', () => {
    loadTrending();
});
